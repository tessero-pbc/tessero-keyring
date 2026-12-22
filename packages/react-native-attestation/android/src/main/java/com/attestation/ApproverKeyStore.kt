package com.attestation

import android.app.KeyguardManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyInfo
import android.security.keystore.KeyPermanentlyInvalidatedException
import android.security.keystore.KeyProperties
import android.util.Log
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import java.io.File
import java.security.KeyStore
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec

/**
 * The phone's approver keys (trust-tasks/vtcApprover) on Android.
 *
 * Each approver secret (a 32-byte Ed25519 seed made in JS) is sealed with its own AES-256-GCM key in the Android
 * Keystore. That key:
 * - needs a strong biometric for every single use (no time window, no PIN or pattern): per-operation auth, opened
 *   only through a BiometricPrompt CryptoObject with BIOMETRIC_STRONG;
 * - ends for good when a fingerprint or face is added or removed (`setInvalidatedByBiometricEnrollment`), and when
 *   the secure lock screen is removed; both read as `LOST`, and nothing is made in its place;
 * - lives in StrongBox when the phone has one, else in the TEE; a key the Keystore reports as outside secure
 *   hardware is refused (`NOT_HARDWARE`).
 *
 * The sealed secret is kept in `noBackupFilesDir`, which Android never backs up or transfers (and the app's backup
 * rules exclude everything besides). The Keystore key itself never leaves the phone.
 *
 * Errors are reported by code, never by the system's words: `BIOMETRIC_<n>` (the prompt's own error code, so 5, 10
 * and 13 are a cancel), `LOST`, `NOT_FOUND`, `EXISTS`, `NOT_HARDWARE`, `NO_ACTIVITY`, `BAD_ALIAS`, `UNAVAILABLE`.
 */
internal class ApproverKeyStore(private val context: Context) {

  companion object {
    private const val TAG = "VRC:ApproverKey"
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val DIRECTORY = "vtc-approver"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val GCM_TAG_BITS = 128
    private const val BLOB_VERSION: Byte = 1

    /** The service name approverKey.ts gives a key: its did:key's multibase, which is base58btc. */
    private val ALIAS = Regex("^keyring\\.vtc-approver\\.z[1-9A-HJ-NP-Za-km-z]{1,120}$")

    fun isAlias(alias: String): Boolean = ALIAS.matches(alias)

    /** version, IV length, IV, ciphertext with its GCM tag. */
    fun encodeBlob(iv: ByteArray, ciphertext: ByteArray): ByteArray {
      require(iv.size in 1..255) { "iv length" }
      return byteArrayOf(BLOB_VERSION, iv.size.toByte()) + iv + ciphertext
    }

    /** Null for anything not written by [encodeBlob]. */
    fun decodeBlob(blob: ByteArray): Pair<ByteArray, ByteArray>? {
      if (blob.size < 2 || blob[0] != BLOB_VERSION) return null
      val ivLength = blob[1].toInt() and 0xff
      if (ivLength == 0 || blob.size <= 2 + ivLength) return null
      return blob.copyOfRange(2, 2 + ivLength) to blob.copyOfRange(2 + ivLength, blob.size)
    }

    /** What `approverKeyCapability` answers, from the lock screen and the strong-biometric check. */
    fun capabilityOf(deviceSecure: Boolean, canAuthenticateStrong: Int): String = when {
      !deviceSecure -> "noLock"
      canAuthenticateStrong == BiometricManager.BIOMETRIC_SUCCESS -> "ready"
      canAuthenticateStrong == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "noBiometric"
      canAuthenticateStrong == BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> "noHardware"
      else -> "unavailable"
    }
  }

  private val keyStore: KeyStore by lazy { KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) } }

  private fun fileOf(alias: String) = File(File(context.noBackupFilesDir, DIRECTORY), alias)

  fun capability(): String {
    val keyguard = context.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
    val strong = BiometricManager.from(context).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
    return capabilityOf(keyguard?.isDeviceSecure == true, strong)
  }

  // --- making -------------------------------------------------------------------------------------------------

  private fun spec(alias: String, strongBox: Boolean): KeyGenParameterSpec {
    val builder = KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .setUserAuthenticationRequired(true)
      .setInvalidatedByBiometricEnrollment(true)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      // Every use, strong biometric only: no window, no device credential.
      builder.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
    } else {
      // Before API 30, -1 is "every use", and such a key opens only through a biometric CryptoObject.
      @Suppress("DEPRECATION")
      builder.setUserAuthenticationValidityDurationSeconds(-1)
    }
    if (strongBox && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) builder.setIsStrongBoxBacked(true)
    return builder.build()
  }

  private fun hasStrongBox(): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.P &&
      context.packageManager.hasSystemFeature(PackageManager.FEATURE_STRONGBOX_KEYSTORE)

  /** StrongBox when the phone has one, else the TEE. Returns where it went. */
  private fun makeWrappingKey(alias: String): String {
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
    if (hasStrongBox()) {
      try {
        generator.init(spec(alias, strongBox = true))
        generator.generateKey()
        return "StrongBox"
      } catch (e: Exception) {
        // StrongBoxUnavailableException, or a StrongBox that refuses this key: the TEE instead.
        Log.w(TAG, "StrongBox refused the approver key, using the TEE: ${e.javaClass.simpleName}")
        runCatching { keyStore.deleteEntry(alias) }
      }
    }
    generator.init(spec(alias, strongBox = false))
    generator.generateKey()
    return "TEE"
  }

  private fun insideSecureHardware(key: SecretKey): Boolean = try {
    val info = SecretKeyFactory.getInstance(key.algorithm, ANDROID_KEYSTORE)
      .getKeySpec(key, KeyInfo::class.java) as KeyInfo
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      info.securityLevel == KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT ||
        info.securityLevel == KeyProperties.SECURITY_LEVEL_STRONGBOX
    } else {
      @Suppress("DEPRECATION")
      info.isInsideSecureHardware
    }
  } catch (e: Exception) {
    false
  }

  private fun forget(alias: String) {
    runCatching { keyStore.deleteEntry(alias) }
    runCatching { fileOf(alias).delete() }
  }

  /** Seals `secret` under a new key; asks for a strong biometric, as the key's first use. Zeroes `secret`. */
  fun seal(activity: FragmentActivity?, alias: String, secret: ByteArray, title: String, promise: Promise) {
    // Only a key this call made is ever undone by it.
    var made = false
    try {
      if (!isAlias(alias)) return promise.reject("BAD_ALIAS", "not an approver key name")
      if (secret.size != 32) return promise.reject("UNAVAILABLE", "an approver secret is 32 bytes")
      if (activity == null) return promise.reject("NO_ACTIVITY", "no screen to ask on")
      if (keyStore.containsAlias(alias) || fileOf(alias).exists()) return promise.reject("EXISTS", "already kept")

      made = true
      val level = makeWrappingKey(alias)
      val key = keyStore.getKey(alias, null) as SecretKey
      if (!insideSecureHardware(key)) {
        forget(alias)
        return promise.reject("NOT_HARDWARE", "this phone keeps keys outside secure hardware")
      }
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(Cipher.ENCRYPT_MODE, key)
      val copy = secret.copyOf()
      ask(activity, title, cipher, promise, onFailure = { forget(alias) }, always = { copy.fill(0) }) { opened ->
        val sealed = opened.doFinal(copy)
        write(alias, encodeBlob(opened.iv, sealed))
        Log.i(TAG, "Approver key sealed ($level)")
        promise.resolve(true)
      }
    } catch (e: Exception) {
      if (made) forget(alias)
      promise.reject("UNAVAILABLE", "could not keep the approver key: ${e.javaClass.simpleName}", e)
    } finally {
      secret.fill(0)
    }
  }

  private fun write(alias: String, blob: ByteArray) {
    val file = fileOf(alias)
    file.parentFile?.mkdirs()
    val partial = File(file.parentFile, "$alias.partial")
    partial.writeBytes(blob)
    if (!partial.renameTo(file)) {
      partial.delete()
      throw IllegalStateException("could not write the sealed key")
    }
  }

  // --- reading ------------------------------------------------------------------------------------------------

  /** Opens the secret for one signature, behind a strong biometric. Resolves the 32 bytes, zeroed natively after. */
  fun open(activity: FragmentActivity?, alias: String, title: String, promise: Promise) {
    try {
      if (!isAlias(alias)) return promise.reject("BAD_ALIAS", "not an approver key name")
      val file = fileOf(alias)
      val key = if (keyStore.containsAlias(alias)) keyStore.getKey(alias, null) as? SecretKey else null
      // A key or file gone (the lock screen was removed, or it was never kept) reads as absent: approverKey.ts says lost.
      if (key == null || !file.exists()) return promise.reject("NOT_FOUND", "no such approver key")
      val (iv, sealed) = decodeBlob(file.readBytes()) ?: return promise.reject("LOST", "the sealed key is not readable")
      if (activity == null) return promise.reject("NO_ACTIVITY", "no screen to ask on")
      val cipher = Cipher.getInstance(TRANSFORMATION)
      try {
        cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(GCM_TAG_BITS, iv))
      } catch (e: KeyPermanentlyInvalidatedException) {
        // Enrolled biometrics changed, or the lock screen was removed: ended for good. Not deleted here: the
        // record decides when (approverKey.ts `remove(did, 'unreadable')`).
        return promise.reject("LOST", "the approver key ended with a change of biometrics or lock screen", e)
      }
      ask(activity, title, cipher, promise) { opened ->
        val secret = try {
          opened.doFinal(sealed)
        } catch (e: AEADBadTagException) {
          return@ask promise.reject("LOST", "the sealed key does not open", e)
        }
        try {
          val out = Arguments.createArray()
          for (b in secret) out.pushInt(b.toInt() and 0xff)
          promise.resolve(out)
        } finally {
          secret.fill(0)
        }
      }
    } catch (e: KeyPermanentlyInvalidatedException) {
      promise.reject("LOST", "the approver key ended with a change of biometrics or lock screen", e)
    } catch (e: Exception) {
      promise.reject("UNAVAILABLE", "could not read the approver key: ${e.javaClass.simpleName}", e)
    }
  }

  /** Deletes the key and its sealed secret. Resolves true when both are gone (absence included). */
  fun delete(alias: String, promise: Promise) {
    try {
      if (!isAlias(alias)) return promise.reject("BAD_ALIAS", "not an approver key name")
      if (keyStore.containsAlias(alias)) keyStore.deleteEntry(alias)
      val file = fileOf(alias)
      if (file.exists() && !file.delete()) return promise.resolve(false)
      promise.resolve(!keyStore.containsAlias(alias))
    } catch (e: Exception) {
      promise.reject("UNAVAILABLE", "could not delete the approver key: ${e.javaClass.simpleName}", e)
    }
  }

  // --- the prompt ---------------------------------------------------------------------------------------------

  /**
   * One BiometricPrompt bound to `cipher`: strong biometric only, with a Cancel button and no PIN, pattern or
   * password. `use` runs with the cipher the prompt opened. A prompt error is reported as `BIOMETRIC_<code>`, with
   * the message starting `code: <n>` as react-native-keychain's do (ownerConfirm.ts reads that shape too).
   */
  private fun ask(
    activity: FragmentActivity,
    title: String,
    cipher: Cipher,
    promise: Promise,
    onFailure: () -> Unit = {},
    always: () -> Unit = {},
    use: (Cipher) -> Unit,
  ) {
    val info = BiometricPrompt.PromptInfo.Builder()
      .setTitle(title.ifBlank { activity.applicationInfo.loadLabel(activity.packageManager).toString() })
      .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
      .setNegativeButtonText(activity.getString(android.R.string.cancel))
      .build()
    val callback = object : BiometricPrompt.AuthenticationCallback() {
      override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
        try {
          val opened = result.cryptoObject?.cipher
          if (opened == null) {
            onFailure()
            promise.reject("UNAVAILABLE", "the prompt returned no key")
          } else {
            use(opened)
          }
        } catch (e: KeyPermanentlyInvalidatedException) {
          onFailure()
          promise.reject("LOST", "the approver key ended with a change of biometrics or lock screen", e)
        } catch (e: Exception) {
          onFailure()
          promise.reject("UNAVAILABLE", "the approver key could not be used: ${e.javaClass.simpleName}", e)
        } finally {
          always()
        }
      }

      override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
        try {
          onFailure()
          promise.reject("BIOMETRIC_$errorCode", "code: $errorCode, msg: $errString")
        } finally {
          always()
        }
      }

      override fun onAuthenticationFailed() {
        // A face or finger not recognised: the prompt stays up for another try.
      }
    }
    activity.runOnUiThread {
      try {
        BiometricPrompt(activity, ContextCompat.getMainExecutor(activity), callback)
          .authenticate(info, BiometricPrompt.CryptoObject(cipher))
      } catch (e: Exception) {
        try {
          onFailure()
          promise.reject("UNAVAILABLE", "could not ask for a biometric: ${e.javaClass.simpleName}", e)
        } finally {
          always()
        }
      }
    }
  }
}
