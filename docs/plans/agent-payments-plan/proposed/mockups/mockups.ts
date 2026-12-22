// PROPOSED mockups for agent-payments-plan.md: the screens the upstream payments change of 2026-12-22 needs (enrolment approval, the waiting phone, the 72-hour wait, approver notices, the key-change warning, an agent-started payment).
// Every screen here is a proposal for agreement, not a decision. Copy marked as the plan's is verbatim from it;
// every other word is PROPOSED. Drawn with scripts/plans/mockup-kit. Regenerate after any change here or to the tokens:
//   node --experimental-strip-types docs/plans/agent-payments-plan/proposed/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/agent-payments-plan/proposed/mockups
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, type Mockup, type Screen, textWidth, writeMockups } from '../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../scripts/plans/mockup-kit/tokens.ts'

const TOP = HEADER_BOTTOM + 24
const BOTTOM = 800 - 34 - 64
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
    title: 'PROPOSED · The new phone, waiting for your other phone (agent pay §3.4, after A3f)',
    draw: (s) => {
      s.header('Approval devices')
      let y = phones(s, TOP + 10)
      y = s.heading('Approve on your other phone', y) + 8
      y = s.body('Riverside FC needs a phone that already approves your payments to say yes. Open Tessero Keyring on it and approve this phone.', y) + 14
      y = fact(s, 'This phone shows as', 'Tessero Keyring — Pixel 8', y)
      y = fact(s, 'Its key', 'did:key:z6Mk…4f2Q', y)
      y = s.label('Waiting… 14 min left. This page carries on by itself once you approve.', y + 4) + 16
      s.secondaryButton('Cancel', BOTTOM)
    },
    omits: { tabBar: ABOVE, primary: 'waiting: nothing to press until the other phone answers.' },
    notes: [
      'Upstream: enrol/finish is refused with permissionDenied and a step-up. Once the other phone answers, the SAME request, sent again unchanged, binds it. The phone keeps the request and doesn\'t sign it again, then ends at A4 "This phone now approves your Riverside FC payments."',
      'Its label and key match what 01 shows on the other phone, so the person can compare them. Lost the only phone: see 03. Words PROPOSED.',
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
      s.primaryButton('Done', BOTTOM)
    },
    omits: { tabBar: ABOVE },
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


writeMockups(path.dirname(fileURLToPath(import.meta.url)), PAY)
