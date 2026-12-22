package com.attestation

import androidx.biometric.BiometricManager
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The pure parts of ApproverKeyStore. The Keystore and the prompt need a phone (see the plan's lab cases). */
class ApproverKeyStoreTest {
  private val did = "z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK"

  @Test
  fun aliasIsTheApproverServiceName() {
    assertTrue(ApproverKeyStore.isAlias("keyring.vtc-approver.$did"))
  }

  @Test
  fun aliasRefusesPathsAndOtherNames() {
    for (bad in listOf(
      "keyring.vtc-approver.",
      "keyring.vtc-approver.../x",
      "keyring.vtc-approver.z6Mk/../../shared_prefs",
      "keyring.vtc-approver.z0OIl", // not base58
      "keyring.uv.$did",
      "vrc_hardware_signing_key",
      "keyring.vtc-approver.$did\n",
    )) assertFalse(bad, ApproverKeyStore.isAlias(bad))
  }

  @Test
  fun blobRoundTrips() {
    val iv = ByteArray(12) { it.toByte() }
    val sealed = ByteArray(48) { (it * 3).toByte() }
    val (readIv, readSealed) = ApproverKeyStore.decodeBlob(ApproverKeyStore.encodeBlob(iv, sealed))!!
    assertArrayEquals(iv, readIv)
    assertArrayEquals(sealed, readSealed)
  }

  @Test
  fun blobRefusesWhatItDidNotWrite() {
    assertNull(ApproverKeyStore.decodeBlob(ByteArray(0)))
    assertNull(ApproverKeyStore.decodeBlob(byteArrayOf(2, 12) + ByteArray(40)))
    assertNull(ApproverKeyStore.decodeBlob(byteArrayOf(1, 0) + ByteArray(40)))
    assertNull(ApproverKeyStore.decodeBlob(byteArrayOf(1, 12) + ByteArray(12)))
  }

  @Test
  fun capabilityNeedsALockScreenAndAStrongBiometric() {
    assertEquals("ready", ApproverKeyStore.capabilityOf(true, BiometricManager.BIOMETRIC_SUCCESS))
    assertEquals("noLock", ApproverKeyStore.capabilityOf(false, BiometricManager.BIOMETRIC_SUCCESS))
    assertEquals("noBiometric", ApproverKeyStore.capabilityOf(true, BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED))
    assertEquals("noHardware", ApproverKeyStore.capabilityOf(true, BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE))
    assertEquals("unavailable", ApproverKeyStore.capabilityOf(true, BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE))
    assertEquals(
      "unavailable",
      ApproverKeyStore.capabilityOf(true, BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED)
    )
  }
}
