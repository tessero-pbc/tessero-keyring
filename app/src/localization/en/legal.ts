/**
 * The first-run notice, Terms of Use and Privacy Notice (plan docs/plans/privacy-compliance-plan.md, 6.1 and 6.2).
 *
 * Source text: docs/legal/{demo-notice,terms-of-use,privacy-notice}.md. These are drafts for counsel; the draft banner
 * stays in the text until counsel signs off. The wording of the sections shared with the public web pages matches those pages. Operator details and figures are
 * `{{interpolation}}` tokens filled from src/legal/constants.ts, the one place that holds them.
 * Steps C and D have shipped.
 * The notice strings equal docs/legal/demo-notice.md verbatim; a test holds them to it.
 */
// prettier-ignore
const legal = {
  "DraftBanner": "Draft for counsel review. Not legal advice.",
  "Notice": {
    "Title": "Before you start",
    "Paragraph1": "Tessero Keyring is a demonstration app maintained by Tessero PBC. Use it for testing only, and do not put real personal, financial or sensitive information in it.",
    "Paragraph2": "Your messages are end-to-end encrypted, so the relay servers cannot read them. They can still see technical data needed to deliver them: your messaging address, your IP address, when messages are sent and how large they are, and, if you turn on notifications, your device's push token.",
    "Paragraph3": "Messages waiting for you on our message relay stay there until your phone collects them. If it does not, they are deleted after 7 days.",
    "Paragraph4": "You must be 18 or older to use this app.",
    "Paragraph5": "The Privacy Notice says how to ask us to delete what our servers hold.",
    "TermsLink": "Terms of Use",
    "PrivacyLink": "Privacy Notice",
    "Agree": "I understand and agree",
    "AgreeHint": "Acknowledges this notice and continues to the app.",
  },
  "Document": {
    "Back": "Back to the notice",
    "Version": "Version {{version}}",
  },
  "Terms": {
    "Title": "Terms of Use",
    "Header": "Terms of Use (demonstration app)",
    "Meta": "Operator: {{operatorDetails}}. Contact: {{privacyContact}}.",
    "What": {
      "Heading": "1. What this is",
      "Body": "Tessero Keyring is a demonstration reference app for decentralised identity and verifiable credentials, provided for testing and evaluation. It is not a production service. There is no promise of availability, continuity or fitness for any purpose.",
    },
    "TestData": {
      "Heading": "2. Test data only",
      "Body": "Use the app with test data. Do not store or send information you could not afford to lose or that is sensitive (government identifiers, health, financial or children's data). Messages may be lost, delayed or deleted at any time.",
    },
    "Who": {
      "Heading": "3. Who may use it",
      "Body": "You must be {{minimumAge}} or older. If you are younger, do not use the app. If we learn that someone under {{minimumAge}} uses it we may remove the data we hold for them.",
    },
    "Seen": {
      "Heading": "4. What we can see",
      "Body": "Messages are end-to-end encrypted between the people in a conversation. The relay servers carry them and cannot read them, but can see technical data such as your messaging address, IP address, message timing and size and, if you enable notifications, a push token. The Privacy Notice sets this out with retention periods.",
    },
    "Acceptable": {
      "Heading": "5. Acceptable use and reporting",
      "Body": "Do not use the app to break the law, harass or abuse anyone, share content that exploits children, spread malware, or interfere with the service. Because messages are end-to-end encrypted we cannot see content and cannot moderate it; you can remove a contact in the app. Report abuse to {{abuseContact}}. We may stop serving an address that abuses the relay itself.",
    },
    "Deletion": {
      "Heading": "6. Deletion",
      "Body": "You can delete a contact, clear a chat or wipe the app on your phone. If your phone has a mailbox on our mailbox server, \"Delete my mailbox data\" in Settings removes it. What our message relay holds cannot yet be deleted from the app: write to {{privacyContact}}. Neither removes copies already on other people's phones or messages already delivered to other people's queues.",
    },
    "End": {
      "Heading": "7. End of the pilot, and changes",
      "Body": "The pilot is planned to end on {{endDate}}, unless we extend it and tell you in the app or by an app update. When it ends, or earlier if we stop the service, we will delete the data held on our servers, whose backups expire within 45 days after that, and record that we did. We will announce any such change in the app or by an app update. We may change these Terms. Material changes are shown in the app or by an app update and need a new acknowledgement.",
    },
    "Warranty": {
      "Heading": "8. No warranty",
      "Body": "The app and relay are provided \"as is\" and \"as available\", without warranties of any kind, to the extent the law allows.",
    },
    "Liability": {
      "Heading": "9. Limitation of liability",
      "Body": "To the extent the law allows, Tessero PBC is not liable for indirect or consequential loss, or loss of data or profit, arising from use of the demonstration app. Nothing here limits liability that cannot be limited by law, for example for death or personal injury caused by negligence, or for fraud. To the extent the law allows, our total liability for all claims relating to the demonstration app is limited to {{liabilityCap}}.",
    },
    "Third": {
      "Heading": "10. Third-party components",
      "Body": "The app talks to services we do not run, including the personal agent (VTA) you choose, Apple and Google notification services, and any room host you join. Their terms and privacy practices are theirs.",
    },
    "Law": {
      "Heading": "11. Governing law",
      "Body": "These Terms are governed by the laws of the State of California. Disputes about these Terms or the app are heard in the courts located in Los Angeles County, California, to the extent the law allows.",
    },
  },
  "Privacy": {
    "Title": "Privacy Notice",
    "Header": "Privacy Notice (Tessero Keyring demonstration app)",
    "Meta": "Last updated: {{lastUpdated}}. Applies to the Tessero Keyring app and the servers Tessero PBC operates for it.",
    "Who": {
      "Heading": "1. Who is responsible",
      "Body": "{{operatorDetails}}, is the controller of the data described in sections 3 and 4. Contact: {{privacyContact}}. EU/UK representative: none appointed, because the app is not offered to or directed at people in the EU or UK. No data protection officer is appointed.",
    },
    "App": {
      "Heading": "2. What this app is",
      "Body": "A demonstration reference app (see the Terms of Use). Your chats, contacts and credentials are stored on your phone, and we keep no copy of them that we can read. Agents, communities and rooms you use keep their own copies of what you give them (section 7).\n\nWe run a message relay, which carries your encrypted messages to and from your contacts and holds them until your phone collects them. We also run a mailbox server for a newer kind of message, used only if you switch it on in the developer options, and a website that shows invitation pages. Some test builds offer notifications, which our message relay sends through Google, and on iPhone then Apple (section 4). A push gateway is planned to take over that job. Builds with app updates switched on also contact our update server (section 7).\n\nWe do not operate your personal agent (VTA), which you choose, or room hosts, communities or witnesses, unless we say so.",
    },
    "Relay": {
      "Heading": "3. What our message servers see",
      "Body": "Messages are end-to-end encrypted. Our servers cannot read them. They can see:\n\n• Your messaging addresses (DIDs, pseudonymous identifiers) and connection records. Why: to connect you and deliver mail. How long: Message relay: no automatic deletion yet. Mailbox server: until you delete the mailbox; sign-in sessions up to 24 hours. Unused accounts are not yet removed automatically.\n\n• The encrypted message, its recipient's address, timestamps and size. Why: to deliver it. How long: Message relay: until your phone collects it, and up to {{undeliveredDays}} days if it does not. Mailbox server: until your phone acknowledges it, and up to {{undeliveredDays}} days if it does not.\n\n• Your IP address. Why: inherent to a network connection. How long: We keep no access log, but an error entry from the web server in front of our message servers can include it, and is kept like the other logs. It is also held in memory to limit abuse. We have not confirmed whether the message relay's own logs ever include IP addresses; the web server's error log can.\n\n• Operational logs. The message relay's normal logs hold no message content and no notification tokens; its warning and error entries can include identifiers such as a connection or messaging-address (DID) identifier. Why: security and fault finding. How long: Up to {{logRetention}} in our logging service, and up to 14 days on each server.\n\n• Backups of the server disks, taken daily. Why: recovery. How long: The last 7 daily backups are kept. A deleted backup can be recovered for up to 30 more days, so deleted data can persist in backups for about 37 days.\n\nWhen you share an invitation, the app may send it to our website to make a short link. No short-link service runs today, so it is not kept.",
    },
    "Gateway": {
      "Heading": "4. Notifications and the push gateway",
      "Body": "Most builds of the app have no notifications. Some test builds do, sent by our message relay itself. This is temporary, until a push gateway can take over.\n\nIn those builds, if you turn notifications on, the app gives our message relay your phone's notification token, issued by Google (Firebase Cloud Messaging), on iPhone too. The relay stores the token, and whether the phone is iOS or Android, with your connection record, in its encrypted database. So the relay knows both which messages wait for you and which device to notify. When a message waits, the relay asks Google to deliver a notification with a fixed, general text; on iPhone, Google passes it to Apple. Google, and Apple on iPhone, learn that a notification for this app was sent to your device at a certain time. The notification carries no message content.\n\nThe relay keeps the token until you turn notifications off. The app then tells the relay to forget it, and tries again later if it cannot reach the relay. It does the same, when next opened, if you block notifications in your phone's settings. Wiping or uninstalling the app does not reliably tell the relay: what it holds then stays until we delete it (section 9). Backups keep it as described in section 3.\n\nNo build is connected to a push gateway yet. When one is and you turn notifications on, this applies instead.\n\nThe gateway holds your push token from Apple or Google, a random handle we create for it, which agent may trigger a wake, and when it was registered. The token is stored unencrypted on the gateway's disk, which is encrypted and where the file has restricted permissions. Our message relay also keeps a random code, not the token, so it can ask for your phone to be woken. Notifications carry no message content. Retention: {{tokenRetention}}. When you switch notifications off or wipe the app, the app asks the gateway to delete every token and handle it holds for you; when you remove an agent from the app, it asks for the one kept for that agent. This works only where the gateway runs a version that supports it, and only if your phone can reach the gateway at that moment. Otherwise, or if you just uninstall the app, the registration stays until the gateway drops it after {{tokenRetention}}. Apple and Google learn that a notification for this app was sent to your device at a certain time.",
    },
    "NotCollect": {
      "Heading": "5. Problem reports, and what we do not collect",
      "Body": "If you choose to send a problem report or feedback, it contains what went wrong, your app version and device, and the app's recent activity log, which can include names and cards exchanged with your contacts. You choose where it goes, through your phone's email or share screen. If you send it to us, we use it to fix problems.\n\nNo name, phone number or email address is needed to use the app. The app contains no analytics or advertising service, and does not use your location or record audio. We do not sell data and do not use it for advertising.",
    },
    "Bases": {
      "Heading": "6. Why we may use it (legal bases)",
      "Body": "• Relaying your messages and keeping your mailbox: performance of the service you asked for (Art. 6(1)(b) GDPR).\n\n• Security logs and abuse prevention: legitimate interests (Art. 6(1)(f)).\n\n• Push token: storing it is strictly necessary to deliver the notification you enabled (ePrivacy Art. 5(3) exemption), with the operating-system permission as your choice.\n\n• The tap that acknowledges the first-run notice is not consent in the GDPR sense; it records that you were told.",
    },
    "Recipients": {
      "Heading": "7. Who receives data",
      "Body": "Apple (APNs) and Google (FCM) for push; our hosting provider {{hostingProvider}} as a processor (our servers run on it: EC2 and storage, backups, logging and alert email, DNS, certificates, secrets, and the website's CloudFront and S3); Firebase on your phone, which creates an installation identifier used for notifications; the people you message; and the agents (including AI agents), communities, rooms and witnesses you connect to, which receive what you send or share with them and keep it under their own rules (a witness with reporting switched on also receives a pseudonymous identifier). Looking up another party's address contacts the server that publishes it, which sees your IP address. When app updates are switched on in a build, the app checks our update server, also hosted by {{hostingProvider}}, each time it starts, and downloads newer app code if there is any; the app checks the code's signature before it uses it. The server sees your IP address, and which platform (iPhone or Android), app build, update channel and update group the check is for. No account, name or device identifier is involved. We keep no access log and no record of which phone checked, but an error entry from the web server can include your IP address, and is kept up to {{otaLogRetention}} in our logging service. If you turn on hardware attestation, each relationship credential you issue also carries a block of evidence that the people you exchange credentials with (and a witness, in a witnessed exchange) keep: your phone's platform (iOS or Android); whether you approved with a biometric (and which) or the device passcode; the public key of a signing key held in your phone's secure hardware; and the certificate chain Apple or Google issued for that key, which on Android can include app, operating-system and security-patch details. The same key is used for every relationship, so people you exchange credentials with can tell they dealt with the same phone. The key is deleted when you wipe the app; we cannot recall evidence others already hold. We disclose to authorities only under our law-enforcement requests policy, and can produce very little.",
    },
    "Transfers": {
      "Heading": "8. Transfers",
      "Body": "Our servers are hosted by {{hostingProvider}} in {{hostingRegion}}. Apple and Google process push data in their own locations. {{transferMechanism}}",
    },
    "Rights": {
      "Heading": "9. Your rights, and how to use them",
      "Body": "Access, correction, erasure, restriction, objection and portability apply where we can identify you. We hold no name or email, so we can identify you only by what the app can prove: control of your messaging address. In Settings, \"Delete my mailbox data\" removes your mailbox, if you have one, and the messages waiting in it or sent by you from our mailbox server. What our message relay holds cannot yet be deleted from the app: write to {{privacyContact}} and send a new invitation link made in your app, which is how we find your records. In a build where the message relay sends notifications, switching them off tells the relay to forget your token. With a push gateway, switching off notifications, wiping the app or removing an agent asks the gateway to remove the matching push registration, where the gateway supports it. If it could not be asked, the registration is removed after {{tokenRetention}}.\n\nTo ask what we hold about an address, write to {{privacyContact}}, quoting the address; we can act on it only if you can prove control of that address. To show it, contact {{privacyContact}}; we may ask you to create a fresh invitation link in the app so we can find your records.\n\nDeleting a contact or wiping the app does not remove copies already delivered to other people's phones or queues. Your address can sign up again unless we block it. You can complain to your data protection authority; in the UK, the ICO.",
    },
    "Children": {
      "Heading": "10. Children",
      "Body": "The app is for people {{minimumAge}} and over. We do not knowingly keep data from younger children and delete it when we learn of it.",
    },
    "Security": {
      "Heading": "11. Security",
      "Body": "Messages are encrypted end to end; connections use TLS; server disks are encrypted; access to servers is limited to named operators. If a breach affects you we will tell you in the app or by an app update.",
    },
    "Changes": {
      "Heading": "12. Changes",
      "Body": "Material changes are shown in the app or by an app update. The pilot ends on {{endDate}}, unless we extend it and tell you in the app or by an app update. When it ends, the data on our servers is deleted, and backups expire within 45 days after that.",
    },
  },
}

export default legal
