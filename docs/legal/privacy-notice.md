# Privacy Notice (Tessero Keyring demonstration app)

> **DRAFT FOR COUNSEL REVIEW. Not legal advice.**
> **Status / open items:** Art. 13-style draft, corrected on 2026-12-08 against the deployed servers (`data-map-and-retention.md`, section 10). Open: publication date, whether production matches this text (A4, A8, the 30-day idle and log periods, hosting). Decided by the owner: no EU/UK representative and no EU transfer mechanism (the app is not directed at the EU or UK), and the legal bases stand as drafted. The wording of sections 1, 3, 4, 5 and 9 now matches the public web pages. Still open: counsel's confirmation of the DPO decision (counsel Q6) and of the draft as a whole; whether the message relay's own logs ever include IP addresses (not confirmed); the gateway version and idle setting deployed behind the push sentences (no build uses a gateway yet); counsel's review of how control of an address is shown (email to privacy@tessero.network and a fresh invitation link). Steps C and D have shipped in the app. Field-level detail and evidence are in `data-map-and-retention.md`.

**Last updated:** December 9, 2026. **Applies to:** the Tessero Keyring app and the servers Tessero PBC operates for it.

## 1. Who is responsible

Tessero PBC, Inc., a Delaware public benefit corporation headquartered in California, is the controller of the data described in sections 3 and 4. Contact: privacy@tessero.network. EU/UK representative: none appointed, because the app is not offered to or directed at people in the EU or UK. No data protection officer is appointed.

## 2. What this app is

A demonstration reference app (see the Terms of Use). Your chats, contacts and credentials are stored on your phone, and we keep no copy of them that we can read. Agents, communities and rooms you use keep their own copies of what you give them (section 7).

We run a message relay, which carries your encrypted messages to and from your contacts and holds them until your phone collects them. We also run a mailbox server for a newer kind of message, used only if you switch it on in the developer options, and a website that shows invitation pages. Some test builds offer notifications, which our message relay sends through Google, and on iPhone then Apple (section 4). A push gateway is planned to take over that job. Builds with app updates switched on also contact our update server (section 7).

We do not operate your personal agent (VTA), which you choose, or room hosts, communities or witnesses, unless we say so.

## 3. What our message servers see

Messages are end-to-end encrypted. Our servers cannot read them. They can see:

| Data | Why | How long |
|---|---|---|
| Your messaging addresses (DIDs, pseudonymous identifiers) and connection records | To connect you and deliver mail | Message relay: no automatic deletion yet. Mailbox server: until you delete the mailbox; sign-in sessions up to 24 hours. Unused accounts are not yet removed automatically |
| The encrypted message, its recipient's address, timestamps and size | To deliver it | Message relay: until your phone collects it, and up to 7 days if it does not. Mailbox server: until your phone acknowledges it, and up to 7 days if it does not |
| Your IP address | Inherent to a network connection | We keep no access log, but an error entry from the web server in front of our message servers can include it, and is kept like the other logs. It is also held in memory to limit abuse. We have not confirmed whether the message relay's own logs ever include IP addresses; the web server's error log can. |
| Operational logs. The message relay's normal logs hold no message content and no notification tokens; its warning and error entries can include identifiers such as a connection or messaging-address (DID) identifier | Security and fault finding | Up to 14 days in our logging service, and up to 14 days on each server |
| Backups of the server disks, taken daily | Recovery | The last 7 daily backups are kept. A deleted backup can be recovered for up to 30 more days, so deleted data can persist in backups for about 37 days |

When you share an invitation, the app may send it to our website to make a short link. No short-link service runs today, so it is not kept.

## 4. Notifications and the push gateway

Most builds of the app have no notifications. Some test builds do, sent by our message relay itself. This is temporary, until a push gateway can take over.

In those builds, if you turn notifications on, the app gives our message relay your phone's notification token, issued by Google (Firebase Cloud Messaging), on iPhone too. The relay stores the token, and whether the phone is iOS or Android, with your connection record, in its encrypted database. So the relay knows both which messages wait for you and which device to notify. When a message waits, the relay asks Google to deliver a notification with a fixed, general text; on iPhone, Google passes it to Apple. Google, and Apple on iPhone, learn that a notification for this app was sent to your device at a certain time. The notification carries no message content.

The relay keeps the token until you turn notifications off. The app then tells the relay to forget it, and tries again later if it cannot reach the relay. It does the same, when next opened, if you block notifications in your phone's settings. Wiping or uninstalling the app does not reliably tell the relay: what it holds then stays until we delete it (section 9). Backups keep it as described in section 3.

No build is connected to a push gateway yet. When one is and you turn notifications on, this applies instead.

The gateway holds your push token from Apple or Google, a random handle we create for it, which agent may trigger a wake, and when it was registered. The token is stored unencrypted on the gateway's disk, which is encrypted and where the file has restricted permissions. Our message relay also keeps a random code, not the token, so it can ask for your phone to be woken. Notifications carry no message content. Retention: 30 days without activity. When you switch notifications off or wipe the app, the app asks the gateway to delete every token and handle it holds for you; when you remove an agent from the app, it asks for the one kept for that agent. This works only where the gateway runs a version that supports it, and only if your phone can reach the gateway at that moment. Otherwise, or if you just uninstall the app, the registration stays until the gateway drops it after 30 days without activity. Apple and Google learn that a notification for this app was sent to your device at a certain time.

## 5. Problem reports, and what we do not collect

If you choose to send a problem report or feedback, it contains what went wrong, your app version and device, and the app's recent activity log, which can include names and cards exchanged with your contacts. You choose where it goes, through your phone's email or share screen. If you send it to us, we use it to fix problems.

No name, phone number or email address is needed to use the app. The app contains no analytics or advertising service, and does not use your location or record audio. We do not sell data and do not use it for advertising.

## 6. Why we may use it (legal bases)

- Relaying your messages and keeping your mailbox: performance of the service you asked for (Art. 6(1)(b) GDPR).
- Security logs and abuse prevention: legitimate interests (Art. 6(1)(f)); the balancing note is in `records-of-processing-and-dpia-screening.md`.
- Push token: storing it is strictly necessary to deliver the notification you enabled (ePrivacy Art. 5(3) exemption), with the operating-system permission as your choice.
- The tap that acknowledges the first-run notice is not consent in the GDPR sense; it records that you were told.

## 7. Who receives data

Apple (APNs) and Google (FCM) for push; our hosting provider Amazon Web Services as a processor (our servers run on it: EC2 and storage, backups, logging and alert email, DNS, certificates, secrets, and the website's CloudFront and S3); Firebase on your phone, which creates an installation identifier used for notifications; the people you message; and the agents (including AI agents), communities, rooms and witnesses you connect to, which receive what you send or share with them and keep it under their own rules (a witness with reporting switched on also receives a pseudonymous identifier). Looking up another party's address contacts the server that publishes it, which sees your IP address. When app updates are switched on in a build, the app checks our update server, also hosted by Amazon Web Services, each time it starts, and downloads newer app code if there is any; the app checks the code's signature before it uses it. The server sees your IP address, and which platform (iPhone or Android), app build, update channel and update group the check is for. No account, name or device identifier is involved. We keep no access log and no record of which phone checked, but an error entry from the web server can include your IP address, and is kept up to 30 days in our logging service. If you turn on hardware attestation, each relationship credential you issue also carries a block of evidence that the people you exchange credentials with (and a witness, in a witnessed exchange) keep: your phone's platform (iOS or Android); whether you approved with a biometric (and which) or the device passcode; the public key of a signing key held in your phone's secure hardware; and the certificate chain Apple or Google issued for that key, which on Android can include app, operating-system and security-patch details. The same key is used for every relationship, so people you exchange credentials with can tell they dealt with the same phone. The key is deleted when you wipe the app; we cannot recall evidence others already hold. We disclose to authorities only under the policy in `law-enforcement-requests-policy.md`, and can produce very little (that file lists it).

## 8. Transfers

Our servers are hosted by Amazon Web Services in US East (N. Virginia). Apple and Google process push data in their own locations. Our servers process data in the United States. The service is not directed at people in the EU or UK, so we do not rely on any EU or UK transfer mechanism, and we do not claim Data Privacy Framework certification.

## 9. Your rights, and how to use them

Access, correction, erasure, restriction, objection and portability apply where we can identify you. We hold no name or email, so we can identify you only by what the app can prove: control of your messaging address. For that reason the main route is in the app:

- **Delete my mailbox data** (Settings) removes your mailbox, if you have one, and the messages waiting in it or sent by you from our mailbox server. Contacts who reached you through it must connect with you again. What our message relay holds cannot yet be deleted from the app: write to privacy@tessero.network and send a new invitation link made in your app, which is how we find your records.
- In a build where the message relay sends notifications, switching them off tells the relay to forget your token. With a push gateway, switching off notifications, wiping the app or removing an agent asks the gateway to remove the matching push registration, where the gateway supports it. If it could not be asked, the registration is removed after 30 days without activity.
- To ask what we hold about an address, write to privacy@tessero.network, quoting the address; we can act on it only if you can prove control of that address. To show it, contact privacy@tessero.network; we may ask you to create a fresh invitation link in the app so we can find your records.

Deleting does not remove copies already delivered to other people's phones or queues. Your address can sign up again unless we block it. You can complain to your data protection authority; in the UK, the ICO.

## 10. Children

The app is for people 18 and over (`children-and-age-policy.md`). We do not knowingly keep data from younger children and delete it when we learn of it.

## 11. Security

Messages are encrypted end to end; connections use TLS; server disks are encrypted; access to servers is limited to named operators (`security-programme.md`). If a breach affects you we will tell you in the app or by an app update (`breach-runbook.md`).

## 12. Changes

Material changes are shown in the app or by an app update. The pilot ends on December 31, 2027, unless we extend it and tell you in the app or by an app update. When it ends, the data on our servers is deleted, and backups expire within 45 days after that.
