# First-run demo notice

> **DRAFT FOR COUNSEL REVIEW. Not legal advice.**
> **Status / open items:** text for the "Before you start" screen (plan §6.1). Needs counsel's approval of the wording, confirmation of the minimum age (A2). Paragraphs 3 and 5 were corrected on 2026-12-08 to match what is deployed (`data-map-and-retention.md`, section 10).

## Text (paste into localization)

**Title:** Before you start

**Paragraph 1:** Tessero Keyring is a demonstration app maintained by Tessero PBC. Use it for testing only, and do not put real personal, financial or sensitive information in it.

**Paragraph 2:** Your messages are end-to-end encrypted, so the relay servers cannot read them. They can still see technical data needed to deliver them: your messaging address, your IP address, when messages are sent and how large they are, and, if you turn on notifications, your device's push token.

**Paragraph 3:** Messages waiting for you on our message relay stay there until your phone collects them. If it does not, they are deleted after 7 days.

**Paragraph 4:** You must be 18 or older to use this app.

**Paragraph 5:** The Privacy Notice says how to ask us to delete what our servers hold.

**Links:** Terms of Use | Privacy Notice

**Button:** I understand and agree

## Notes for counsel

- The 7 days are the message relay's expiry (`data-map-and-retention.md`, section 10), which contact messages go through; the mailbox has the same figure.
- "If you turn on notifications" reflects that push is off by default (`PUSH_GATEWAY_URL` empty; R).
- The notice does not mention what Apple and Google see about push delivery; the Privacy Notice does.
- The acknowledgement is a tap stored with a version number. It is not consent under Art. 6(1)(a), and the Privacy Notice says so.
