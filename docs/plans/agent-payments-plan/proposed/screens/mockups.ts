// PROPOSED mockups for agent-payments-plan.md: 01 to 06, the screens the upstream payments change of 2026-12-22 needs; 07 to 40, the frames §6.1 lists as not drawn, and 41 and 42, the Appendix's Flow G (not in this plan), with the plan's words.
// The story-by-story gap frames (S01 to S60, and the website's W01 to W03) are drawn by ../stories/mockups/stories.ts.
// Every screen here is a proposal for agreement, not a decision. Copy marked as the plan's is verbatim from it;
// every other word is PROPOSED. Drawn with scripts/plans/mockup-kit. Regenerate after any change here or to the tokens:
//   node --experimental-strip-types docs/plans/agent-payments-plan/proposed/screens/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/agent-payments-plan/proposed/screens
// Drawn with the mockup kit's Tessero theme as of 38418c72b (tokens 082db246125f). This branch's kit draws with other
// colours and fonts (brands/tessero has no mockup-tokens.mjs here), so these pictures sit outside a mockups/ folder, which
// check-plans.ts would compare with the branch's tokens. To regenerate, check out kit.ts and tokens.ts from 38418c72b in
// scripts/plans/mockup-kit, run the commands above, delete the sheet.manifest.json the sheet writes, and restore both.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, type Mockup, type Screen, TAB_TOP, textWidth, writeMockups } from '../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../scripts/plans/mockup-kit/tokens.ts'

const TOP = HEADER_BOTTOM + 24
const BOTTOM = 800 - 34 - 64
/** A primary button's top on a screen with the tab bar. */
const TABBED = TAB_TOP - 16 - 48
/** §6.2: "K1–K4 under My Agent or the community screen, with the tab bar"; so are the Approval devices frames of Flows A, C and F (strip c1 lights My Agent). */
const ON_TABS = 'myAgent' as const
const RIGHT = CONTENT_X + CONTENT_W
const INK = tok('button.primary.fill') as string
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const ERROR = tok('color.error') as string
const ABOVE = 'pushed above the tabs, like the plan\'s other screens of this flow.'

const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }
const chevron = (s: Screen, cy: number): void => { s.parts.push(`<path d="M${RIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`) }
/** A label/value pair, the plan's K5a style: muted label above the value. */
const fact = (s: Screen, label: string, value: string, y: number): number => {
  const yy = s.label(label, y)
  return s.text(value, yy + 2, { lineHeight: 24 }) + 10
}
/** K5a's detail row: muted label on the left, the value on the right (or below, when long). */
const factRow = (s: Screen, label: string, value: string, y: number): number => {
  s.text(label, y, { size: 14, color: MUTED, width: 90 })
  const w = textWidth(value, 16, true)
  const yy = w <= CONTENT_W - 100
    ? s.text(value, y, { size: 16, bold: true, x: RIGHT - w, width: w + 2 })
    : s.text(value, y, { size: 16, bold: true, x: CONTENT_X + 96, width: CONTENT_W - 96, lineHeight: 21 })
  rule(s, yy + 8)
  return yy + 18
}
/** A warning band (the liability line, the rule-4 alert): tinted box, bold first line. */
const band = (s: Screen, text: string, y: number, color = ERROR): number => {
  const lines = Math.ceil(textWidth(text, 16) / (CONTENT_W - 28)) + 0.4
  const h = Math.round(lines * 22 + 22)
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${color}" fill-opacity="0.10" stroke="${color}" stroke-width="1.5"/>`)
  s.text(text, y + 11, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22, color })
  return y + h + 16
}
const destructive = (s: Screen, label: string, y: number): number => {
  s.parts.push(
    `<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="48" rx="${tok('button.primary.radius')}" fill="${ERROR}"/>`,
    `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 30}" font-size="18" font-weight="700" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`,
  )
  return y + 48
}
const clock = (s: Screen, y: number): number => {
  const cx = CONTENT_X + CONTENT_W / 2
  s.parts.push(`<circle cx="${cx}" cy="${y + 34}" r="30" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx} ${y + 16} v18 l12 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
  return y + 84
}
const phones = (s: Screen, y: number): number => {
  const cx = CONTENT_X + CONTENT_W / 2
  s.parts.push(
    `<rect x="${cx - 62}" y="${y}" width="40" height="70" rx="7" fill="none" stroke="${INK}" stroke-width="3"/>`,
    `<rect x="${cx + 22}" y="${y}" width="40" height="70" rx="7" fill="none" stroke="${MUTED}" stroke-width="3" stroke-dasharray="5 4"/>`,
    `<path d="M${cx - 14} ${y + 35} h28 m-8 -7 l8 7 l-8 7" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  )
  return y + 88
}
const field = (s: Screen, placeholder: string, y: number, value?: string): number => {
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="44" rx="10" fill="${tok('color.modalBackground')}" stroke="${MUTED}" stroke-width="1.2"/>`,
    `<circle cx="${CONTENT_X + 20}" cy="${y + 20}" r="7" fill="none" stroke="${MUTED}" stroke-width="2"/><path d="M${CONTENT_X + 25} ${y + 25} l6 6" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`)
  s.text(value ?? placeholder, y + 11, { size: 16, x: CONTENT_X + 40, width: CONTENT_W - 60, color: value ? undefined : MUTED })
  return y + 56
}
const agentRow = (s: Screen, name: string, step: string, where: string, word: string, y: number): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 120 })
  const ww = textWidth(word, 14, true)
  s.text(word, y + 2, { size: 14, bold: true, color: word === 'Waiting for you' ? ERROR : MUTED, x: RIGHT - 24 - ww, width: ww + 4 })
  chevron(s, y + 22)
  let yy = s.text(step, y + 26, { size: 16, width: CONTENT_W - 30 })
  yy = s.text(where, yy + 2, { size: 14, color: MUTED, width: CONTENT_W - 30 })
  rule(s, yy + 10)
  return yy + 22
}

// ---------------------------------------------------------------- what the upstream payments change a4b80e1e8 needs
const PAY: Mockup[] = [
  {
    file: '01-approve-new-device.svg',
    title: 'PROPOSED · Approve a new approval device, on the phone that already approves (agent pay §3.4, enrolment rule A)',
    draw: (s) => {
      s.header('Approval devices')
      let y = s.text('Riverside FC asks', TOP, { size: 14, bold: true, color: MUTED })
      y = s.heading('Add a phone that can approve your payments?', y + 4) + 8
      y = s.body('Someone is adding a new approval device for your Riverside FC payments. Approve only if it\'s yours and you\'re adding it now.', y) + 14
      y = fact(s, 'New device', 'Tessero Keyring — Pixel 8', y)
      y = fact(s, 'Its key', 'did:key:z6Mk…4f2Q', y)
      y = fact(s, 'Started', 'Today 09:40 · 14 min left', y)
      y = band(s, 'If you didn\'t start this, tap Decline. Someone else may be using your account.', y)
      y = s.primaryButton('Approve', BOTTOM - 60)
      s.secondaryButton('Decline', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: [
      'Upstream rule A: a second or later enrolment needs a step-up answered by a live approver of the member. It is offered only there: never a passkey, never the phone being added.',
      'It shows the new approver\'s label and DID, and is NOT a payment: no amount, card or seller. "Approve" asks for the biometric, as K5b does.',
      'The enrolment stays open 15 more minutes, so the time left comes from there. Every word on this screen is PROPOSED.',
    ],
  },
  {
    file: '02-waiting-for-other-phone.svg',
    title: 'PROPOSED · The new phone, held: approve it on your other phone, then "I approved it — continue" (agent pay §3.4, after A3f)',
    draw: (s) => {
      s.header('Approval devices')
      let y = s.text('Approve this phone on your other phone', TOP - 6, { size: 22, bold: true, lineHeight: 27 }) + 8
      y = s.text('Riverside FC needs a phone that already approves your payments to say yes. Approve this phone there, then come back and tap "I approved it — continue".', y, { size: 16, lineHeight: 21 }) + 12
      y = factRow(s, 'Shows as', 'Tessero Keyring — Pixel 8', y)
      y = factRow(s, 'Its key', 'did:key:z6Mk…4f2Q', y)
      const cx = CONTENT_X + CONTENT_W / 2
      s.parts.push(`<rect x="${cx - 55}" y="${y}" width="110" height="110" rx="6" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>`)
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3) % 4 < 2) s.parts.push(`<rect x="${cx - 46 + i * 19}" y="${y + 9 + j * 19}" width="15" height="15" fill="${INK}"/>`)
      s.text('Or scan this code with it · 14 min left', y + 116, { size: 14, color: MUTED, anchor: 'middle' })
      const b = s.primaryButton('I approved it — continue', TABBED - 60)
      s.secondaryButton('Cancel', b + 12)
      s.tabBar(ON_TABS)
    },
    notes: [
      'Upstream payments branch (fix A, not released): a later phone\'s enrol/finish is refused permissionDenied with a step-up hand-off and held 15 minutes. Each tap of "I approved it — continue" sends the IDENTICAL request again, once, never on a timer; the phone does not sign it again. Approved: A4.',
      'The label and key match 01 on the other phone. Still held: S52; ran out: S53; declined: S48. Words PROPOSED.',
      'QUESTION: does the other phone scan the code, or only open the notice (S47)?',
    ],
  },
  {
    file: '03-cooling-off.svg',
    title: 'PROPOSED · 72 hours before a new approval device can be added (agent pay A3, enrollmentCoolingOff)',
    draw: (s) => {
      s.header('Approval devices')
      let y = clock(s, TOP + 6)
      y = s.heading('You can add a phone again on Fri 25 Dec at 09:40', y) + 8
      y = s.body('Every phone that approved your Riverside FC payments was removed on Tue 22 Dec at 09:40. To keep your cards safe, a new one can be added 72 hours later.', y) + 14
      y = s.label('Didn\'t remove them yourself? Freeze your cards on Riverside FC\'s website.', y) + 16
      s.primaryButton('Done', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: [
      'Upstream A+: enrol/start refuses payments:enrollmentCoolingOff (retryable) with details.retryAfter. The time shown is retryAfter, in the phone\'s own time zone. Nothing is sent and no key is made.',
      'It starts when the last approver is removed, by the member or by a key change (rule C, see 05). Words PROPOSED.',
    ],
  },
  {
    file: '04-change-you-didnt-make.svg',
    title: 'PROPOSED · An approver notice: a change you didn\'t make (agent pay, approvers/notices/0.1 rule 4)',
    draw: (s) => {
      s.header('Approval devices')
      let y = band(s, 'A change you didn\'t make?', TOP)
      y = s.heading('A phone was added that can approve your payments', y) + 8
      y = fact(s, 'At', 'Riverside FC', y)
      y = fact(s, 'Device', '"Pixel 8" · did:key:z6Mk…4f2Q', y)
      y = fact(s, 'When', 'Today 09:40', y)
      y = s.body('If you didn\'t add it, someone else may control your account. Freeze your cards on Riverside FC\'s website now, then remove that phone.', y) + 14
      y = s.primaryButton('I didn\'t add it', BOTTOM - 120)
      y = s.secondaryButton('Open approval devices', y + 12)
      s.tertiaryButton('I added it', y + 8)
    },
    omits: { tabBar: ABOVE },
    notes: [
      'Upstream B: pull only. The approver key reads notices/0.1 when the app opens and on a timer, and keeps the "after" cursor per approver. Kinds: enrollmentHeld, enrolled, removed. A removed phone can still read for 30 days, so it learns why.',
      'Rule 4 says to say plainly that someone else controls the DID, and how to stop the cards. "I didn\'t add it" opens the website\'s freeze page (PROPOSED; no in-app freeze exists). Words PROPOSED.',
    ],
  },
  {
    file: '05-key-change-warning.svg',
    title: 'PROPOSED · Before a key change: it removes every approval device (agent pay, rule C)',
    draw: (s) => {
      s.header('<the key change screen>', { assumed: 'Where Keyring changes the member DID\'s keys is an open question (see the companion).' })
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('This removes your approval devices', y)
        yy = sh.body('After a key change, no phone can approve your payments at Riverside FC or Hill Choir. You can add one again after 72 hours.', yy + 6) + 12
        yy = sh.label('2 phones approve payments today.', yy) + 18
        yy = sh.primaryButton('Change keys anyway', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over the screen that changes keys.' },
    notes: [
      'Upstream C: a change to the member\'s DID-document keys removes every approver and starts the 72 hours.',
      'OPEN: which actions change a persona DID\'s keys. Words PROPOSED.',
    ],
  },
  {
    file: '06-approve-agent-payment.svg',
    title: 'PROPOSED · Approve a payment your agent started (agent pay B3 variant, memberStepUp rule D)',
    draw: (s) => {
      s.header('Approve a payment')
      let y = band(s, 'Who answers for spending on a shared card isn\'t settled yet. Approve only payments you started.', TOP - 8)
      y = s.text('Your agent started this payment. Riverside FC asks you to approve it.', y - 4, { size: 16, bold: true, lineHeight: 22 }) + 8
      y = s.display('Up to 40.00 USD', y) + 4
      y = fact(s, 'Seller', 'sportshop.example/kit/ball-5', y)
      y = fact(s, 'Card', 'Club card · visa ···· 4242', y)
      y = fact(s, 'Group', 'Under-10 coaches', y)
      y = s.label('Started by your agent · 2 min left', y) + 8
      y = s.primaryButton('Approve', BOTTOM - 60)
      s.secondaryButton('Decline', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: [
      'Upstream D: memberStepUp (off, always, or above an amount) on cards/limits or groups/open, off by default. When it applies, a pay signed with the member\'s DID names maxAmount and takes the same step-up as a sign-in-key pay.',
      'The words reused from K5a (plan B3) are the warning, the card, group, seller and amount. The new line saying who started it is PROPOSED. The phone opens it from the agent\'s request, not from a scanned code.',
    ],
  },
]


// ---------------------------------------------------------------- the plan's own "not drawn" frames (§6.1), with its exact words
const AD = 'Approval devices'
const NO_TABS = 'opens over the tabs from the scanner or the paste, as K5 to K8 do (§6.2).'
/** K8a's form: the whole message in the error notice, then the buttons the frame names. */
const notice = (file: string, frame: string, header: string, msg: string, buttons: string[], note: string): Mockup => ({
  file,
  title: `PROPOSED drawing · ${frame} (agent pay §6.1; the plan's words)`,
  draw: (s) => {
    s.header(header)
    s.errorNotice(msg, TOP - 8)
    let y = (header ? TABBED : BOTTOM) - (buttons.length - 1) * 60
    buttons.forEach((b, i) => { y = (i === 0 ? s.primaryButton(b, y) : s.secondaryButton(b, y)) + 12 })
    if (header) s.tabBar(ON_TABS)
  },
  // An Approval devices frame (its header) sits on the tabs, as K1 to K4 do; a Flow B frame opens over them.
  omits: header ? undefined : { tabBar: NO_TABS },
  notes: [note],
})
/** K6's form: a mark and the message, centred, then the buttons. */
const result = (file: string, frame: string, header: string, msg: string, buttons: string[], note: string, mark: 'tick' | 'wait' = 'tick'): Mockup => ({
  file,
  title: `PROPOSED drawing · ${frame} (agent pay §6.1; the plan's words)`,
  draw: (s) => {
    s.header(header)
    const cx = CONTENT_X + CONTENT_W / 2
    s.parts.push(mark === 'tick'
      ? `<circle cx="${cx}" cy="${TOP + 40}" r="24" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx - 10} ${TOP + 40} l7 7 l13 -14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
      : `<circle cx="${cx}" cy="${TOP + 40}" r="22" fill="none" stroke="${SOFT}" stroke-width="5"/><path d="M${cx} ${TOP + 18} a22 22 0 0 1 22 22" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`)
    s.text(msg, TOP + 84, { bold: true, anchor: 'middle', lineHeight: 26 })
    let y = (header ? TABBED : BOTTOM) - (buttons.length - 1) * 60
    buttons.forEach((b, i) => { y = (i === 0 ? s.primaryButton(b, y) : s.secondaryButton(b, y)) + 12 })
    if (header) s.tabBar(ON_TABS)
  },
  omits: header
    ? (buttons.length ? undefined : { primary: 'waiting: nothing to press.' })
    : (buttons.length ? { tabBar: NO_TABS } : { tabBar: NO_TABS, primary: 'waiting: nothing to press.' }),
  notes: [note],
})
const deviceRow = (s: Screen, name: string, sub: string, y: number, remove: boolean): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 90 })
  if (remove) s.text('Remove', y + 2, { size: 16, bold: true, color: ERROR, x: RIGHT - textWidth('Remove', 16, true) - 2, width: 80 })
  const yy = s.text(sub, y + 26, { size: 14, color: MUTED })
  rule(s, yy + 10)
  return yy + 22
}
const INTRO = "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards."
const ND: Mockup[] = [
  notice('07-a0n-no-lock.svg', 'A0n, no screen lock or biometric', AD, 'To approve payments, this device needs a screen lock and Face ID or a fingerprint set up. Set them up in Settings, then come back.', ['Done'], 'Nothing is sent. On return from Settings, A1 checks again.'),
  notice('08-a0n-cant-keep-key.svg', "A0n, a device that can't keep the key", AD, "This device can't keep an approval key safely, so it can't approve payments. You can approve on another phone of yours: add it in Tessero Keyring there. Or, on a computer, add the VTI browser wallet on Riverside FC's website.", ['Done'], 'Nothing is sent. Whether a device can hold the key is the pre-plan\'s rule.'),
  notice('09-a1l-stopped-approving.svg', 'A1l, Face ID or fingerprints changed', AD, "This phone stopped approving your Riverside FC payments on 18 Dec, because the Face ID or fingerprints on it changed. Add it again.", ['Add this phone again'], 'Shown in the community\'s Payments section or on K1b. "Add this phone again" removes the old device at the community, then A3.'),
  notice('10-a3a-agent-no-longer-accepts.svg', 'A3a', AD, 'Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent.', ['Done'], 'Nothing sent; the agent is held.'),
  notice('11-a3e-cant-reach-agent.svg', 'A3e', AD, "Tessero Keyring couldn't reach your agent. Nothing was added. Try again.", ['Try again'], 'The button is the "Try again" the frame\'s action names.'),
  notice('12-a3g-cant-reach-community.svg', 'A3g', AD, "Tessero Keyring couldn't reach Riverside FC. Nothing was added. Try again.", ['Try again'], 'The button is the "Try again" the frame\'s action names.'),
  notice('13-a3h-agent-didnt-answer.svg', 'A3h', AD, "Your agent didn't answer. Check your connection, then try again.", ['Try again', 'Done'], '"Try again" reopens the agent session, as My Agent\'s does.'),
  notice('14-a4e-not-added.svg', 'A4e', AD, "Riverside FC didn't add this phone. Try again.", ['Done'], 'The key is deleted.'),
  result('15-a5-added-from-a-scan.svg', 'A5, added after a scan', AD, 'This phone now approves your Riverside FC payments. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], 'The scanned code is not reused.'),
  {
    file: '16-b0p-paste-a-payment-link.svg',
    title: "PROPOSED drawing · B0p, Paste a payment link (agent pay §6.1; the plan's words)",
    draw: (s) => {
      s.header(AD)
      let y = s.body(INTRO, TOP) + 16
      y = deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true)
      s.primaryButton('Paste a payment link', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['The Payments section\'s button, or the scanner\'s own Paste a link screen. It reads the clipboard once and routes the text as a scan. Its place on this screen is PROPOSED.'],
  },
  notice('17-b0e-not-a-payment-link.svg', 'B0e', '', "That isn't a payment link. Copy the link from the website first.", ['Done'], 'Nothing sent.'),
  notice('18-b0x-link-from-another-app.svg', 'B0x, a link from another app', '', 'Tessero Keyring doesn\'t open payment links from other apps. If you started this payment, scan its code in Tessero Keyring, or copy the link and tap "Paste a payment link".', ['Done'], 'Refused before any request. The code is not spent, so scanning or pasting it still works.'),
  notice('19-b2l-stopped-approving.svg', 'B2l, after a scan', '', "This phone stopped approving your Riverside FC payments on 18 Dec, because the Face ID or fingerprints on it changed. Add it again.", ['Add this phone again', 'Done'], 'Nothing sent.'),
  notice('20-b2b-doesnt-match.svg', 'B2b', '', "This request doesn't match the payment. Nothing was approved.", ['Done'], 'Nothing sent.'),
  notice('21-b2v-cant-confirm.svg', 'B2v', '', "We couldn't confirm this request is from Riverside FC. Nothing was approved.", ['Done'], 'Nothing sent.'),
  notice('22-b2r-already-opened.svg', 'B2r', '', 'This code was already opened. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], 'Nothing sent.'),
  notice('23-b3a-agent-no-longer-accepts.svg', 'B3a', '', 'Your agent no longer accepts this phone. Nothing was approved. Reconnect this phone to your agent in My Agent.', ['Done'], 'Nothing sent; the agent is held.'),
  notice('24-b3e-cant-reach-agent.svg', 'B3e', '', "Tessero Keyring couldn't reach your agent. Nothing was approved. Try again.", ['Try again'], 'The button is the "Try again" the frame\'s action names.'),
  notice('25-b3g-cant-reach-community.svg', 'B3g', '', "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again.", ['Try again'], 'The button is the "Try again" the frame\'s action names.'),
  notice('26-b3h-agent-didnt-answer.svg', 'B3h', '', "Your agent didn't answer. Check your connection, then try again. Nothing was approved.", ['Try again', 'Done'], '"Try again" while the code still works.'),
  notice('27-b3u-agent-needs-update.svg', 'B3u', '', 'Your agent needs an update before it can approve payments. Nothing was sent.', ['Done'], 'Nothing sent.'),
  notice('28-b3r-expired.svg', 'B3r, refused as expired', '', 'This code has expired. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], 'The community refused the approval. No "Done" is named for this case; it is drawn as the others.'),
  notice('29-b3r-cant-approve.svg', "B3r, refused: can't approve", '', 'This phone can\'t approve at Riverside FC any more: it was removed there, or you are no longer a member. Nothing was paid. If you are still a member, add it again, then press "I approved it — continue" on the website.', ['Add this phone', 'Done'], 'The community answered approverNotBound. Done (PROPOSED) closes it, for a member who was removed from the community.'),
  notice('30-b3r-invalid.svg', 'B3r, refused as invalid', '', 'Riverside FC didn\'t accept this approval. Nothing was paid. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], 'The community refused the approval.'),
  result('31-b4w-waiting-to-pay.svg', 'B4w', '', 'Waiting for Riverside FC to pay…', [], 'Asks the community\'s status with the card and reference; "not found" means not yet.', 'wait'),
  result('32-b4p-paid.svg', 'B4p', '', 'Paid.', ['Done'], 'From the community\'s status.'),
  result('33-b4n-not-paid.svg', 'B4n', '', 'Not paid. Nothing was charged.', ['Done'], 'From the community\'s status.'),
  {
    file: '34-c0-lost-a-phone.svg',
    title: "PROPOSED drawing · C0, Lost a phone? (agent pay §6.1; the plan's words)",
    draw: (s) => {
      s.header(AD)
      let y = s.body(INTRO, TOP) + 16
      y = deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true) + 6
      s.label('Lost a phone? Remove it on Riverside FC\'s website, under "Your approval devices".', y)
      s.primaryButton('Use this phone at a community', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['A line on K1b and in the Payments section. Once Flow F is built it reads "Lost a phone? See all your approval devices." and opens F1.'],
  },
  notice('35-c2e-didnt-remove.svg', 'C2e', AD, "Riverside FC didn't remove this phone. Try again.", ['Try again'], 'The key is kept.'),
  {
    file: '36-e1-developer-switch.svg',
    title: "PROPOSED drawing · E1, the Agent payments (test) switch (agent pay §6.1; the plan's words)",
    draw: (s) => {
      s.header('Developer options')
      let y = s.placeholder(TOP, [200, 120]) + 18
      y = s.placeholder(y, [180, 140]) + 18
      s.text('Agent payments (test)', y + 8, { bold: true, width: CONTENT_W - 60 })
      const x = RIGHT - 44
      s.parts.push(`<rect x="${x}" y="${y + 6}" width="44" height="26" rx="13" fill="${SOFT}"/>`, `<ellipse cx="${x + 13}" cy="${y + 19}" rx="10" ry="10" fill="#FFFFFF"/>`)
    },
    omits: { tabBar: 'not one of K1 to K4: the existing Developer options screen, which opens from Settings over the tabs.', primary: 'the new row is a switch; the screen has no main action.' },
    notes: ['Off. The grey bars stand for the existing rows. Turning it on shows the Payments entries (E2).'],
  },
  {
    file: '37-f1-phones-that-approve.svg',
    title: "PROPOSED drawing · F1, the phones that approve (agent pay §6.1; the plan's words)",
    draw: (s) => {
      s.header(AD)
      let y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 14
      y = deviceRow(s, 'This phone', 'added 18 Dec', y, false)
      deviceRow(s, 'Tessero Keyring — Pixel 8', 'added 12 Dec', y, true)
      s.tabBar(ON_TABS)
    },
    omits: { primary: 'a list; "Remove" is on each other phone.' },
    notes: ['Read from the community\'s approver list. The plan gives the rows as "This phone · added 18 Dec"; the two-line layout is PROPOSED.'],
  },
  {
    file: '38-f2-remove-other-phone.svg',
    title: "PROPOSED drawing · F2, remove another phone (agent pay §6.1; the plan's words)",
    draw: (s) => {
      s.header(AD)
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove "Tessero Keyring — Pixel 8" at Riverside FC?', y)
        yy = sh.body("It will stop approving your Riverside FC payments. The phone itself isn't changed.", yy + 6) + 20
        yy = destructive(sh, 'Remove', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over F1 that covers the tab bar, as K1c\'s does.', primary: 'the main action is destructive, drawn in the error colour, as K1c\'s is.' },
    notes: ['"Remove" sends the community\'s approver revoke for that phone.'],
  },
  {
    file: '39-f3-list-after-remove.svg',
    title: "PROPOSED drawing · F3, the list without that phone (agent pay §6.1; the plan's words)",
    draw: (s) => {
      s.header(AD)
      const y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 14
      deviceRow(s, 'This phone', 'added 18 Dec', y, false)
      s.tabBar(ON_TABS)
    },
    omits: { primary: 'a list; nothing to press.' },
    notes: ['F1 after the removal.'],
  },
  notice('40-f2e-didnt-remove.svg', 'F2e', AD, "Riverside FC didn't remove it. Try again.", ['Try again'], 'Back to F2.'),
  {
    file: '41-g1-what-i-approved.svg',
    title: "PROPOSED drawing · G1, What I approved (not in this plan, wording assumed) (agent pay Appendix, Flow G)",
    draw: (s) => {
      s.header('What I approved')
      const y = s.text('sportshop.example · up to 40.00 USD · 18 Dec 14:03', TOP, { width: CONTENT_W, lineHeight: 24 }) + 10
      rule(s, y)
    },
    omits: { tabBar: 'G1\'s placement is not in §6.2 (not in this plan, wording assumed); not one of K1 to K4.', primary: 'a list; nothing to press.' },
    notes: ['Not in this plan (stretch, US-28): unscheduled. Read from the phone\'s own record of approvals. The plan marks this wording as assumed.'],
  },
  {
    file: '42-g2-waiting-notice.svg',
    title: "PROPOSED drawing · G2, a waiting notice (not in this plan, wording assumed) (agent pay Appendix, Flow G)",
    draw: (s) => {
      s.header('')
      s.parts.push(`<rect x="${CONTENT_X}" y="${TOP - 70}" width="${CONTENT_W}" height="96" rx="14" fill="#FFFFFF" stroke="${SOFT}" stroke-width="1.5"/>`)
      s.text('A payment at Riverside FC is waiting for your approval.', TOP - 56, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22 })
      s.primaryButton('Open', BOTTOM)
    },
    omits: { tabBar: 'a system notice over whatever is open.' },
    notes: ['Not in this plan (stretch, US-29): unscheduled. Waits on the community telling the phone. The plan marks this wording as assumed. "Open" opens B2.'],
  },
]

writeMockups(path.dirname(fileURLToPath(import.meta.url)), [...PAY, ...ND])
