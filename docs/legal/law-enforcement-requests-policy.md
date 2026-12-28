# Law-enforcement requests policy and transparency page skeleton

> **DRAFT FOR COUNSEL REVIEW. Not legal advice.**
> **Status / open items:** modelled on Signal's `signal.org/bigbrother/` page (primary page read by the research session; R §3.4). Open: whether requests go to the privacy address (assumed: privacy@tessero.network) or a separate legal one, user-notice policy, handling of Australian TOLA and UK IPA technical capability notices (counsel Q10), US legal process rules (SCA/ECPA, CLOUD Act; M), non-US requests.

## 1. Principles

We hold little and say so. We respond only to valid legal process addressed to Tessero PBC, Inc. (privacy@tessero.network), review each request with counsel, push back on overbroad ones, and tell affected people where we may and can (we usually cannot identify them).

## 2. What we can produce

Content: none; we hold only ciphertext and cannot decrypt it (R §3, §8). Possible, while it exists (see `data-map-and-retention.md`):

| Item | Held by | For how long |
|---|---|---|
| Whether an address (DID) has a mailbox, and its activity timestamps | Mailbox | Until account removal or dormant prune |
| Queued ciphertext, recipient/sender hashes, timing and size | Mailbox | Up to 7 days |
| Queued ciphertext, connection records and their identifiers | Message relay (`data-map-and-retention.md`, section 10) | Until collected (queued messages); connection records indefinitely |
| Disk backups of the above | Both | The last 7 daily snapshots, plus up to 30 days in the deletion recovery bin |
| A push token, handle and controller VTA DID, if notifications are on | Gateway | 30 days without activity |
| IP addresses | Not in the message relay's normal (warn-level) logs as far as verified `[to verify: whether the relay logs IP addresses at any level]`; the web server's error log (Caddy, shipped to the logging service) can include them, kept 14 days; momentarily in memory; the host provider may hold network logs `[to verify]` | n/a |
| Log lines | Message relay, mailbox | 14 days in the logging service (the unused gateway host's log group is kept 30 days) |

We hold no names, phone numbers or email addresses. Apple and Google hold their own push records and must be approached directly.

## 3. Procedure

1. Log receipt date, requester, legal basis, scope.
2. Verify authenticity and jurisdiction; counsel reviews.
3. Narrow to what exists; produce the minimum; keep a copy of what was produced.
4. Notify the affected person where lawful and possible; otherwise record why not.
5. Add the entry to the transparency page.

Emergency (imminent harm) requests: `[counsel to define standard]`.

## 4. Transparency page skeleton (publish at `[URL]`)

> **Requests we have received.** We have not received any request as of December 9, 2026. For each future request we publish: date received, type (subpoena, warrant, court order, other), requesting country, what we produced, and "we cannot turn over information we never had" where that applies.

| Date | Type | Country | Produced |
|---|---|---|---|
| none yet | | | |
