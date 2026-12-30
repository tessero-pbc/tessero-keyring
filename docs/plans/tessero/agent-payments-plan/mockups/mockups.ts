// Mockups for agent-payments-plan.md, as decided (D29, 2026-12-22): 01 to 06, the screens upstream's payments branch
// needs (A3s, A3w, A3c, N1, K0, B3s); 07 to 42, the frames §6.1 lists as not drawn, in its words or D29's.
// The other frames, story by story, are drawn by ../stories/mockups/stories.ts, which also writes ../web/.
// Drawn with scripts/plans/mockup-kit. Regenerate after any change here or to the tokens:
//   node --experimental-strip-types docs/plans/tessero/agent-payments-plan/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/tessero/agent-payments-plan/mockups
// This file also exports the drawing helpers stories.ts uses; it writes its SVGs only when run itself.
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, type Mockup, type Screen, TAB_TOP, textWidth, wrap, writeMockups } from '../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../scripts/plans/mockup-kit/tokens.ts'

// ---------------------------------------------------------------- shared geometry and colours
export const PX = 20, PY = 20, PW = 360, PH = 780
export const TOP = HEADER_BOTTOM + 24
export const BOTTOM = 800 - 34 - 64
/** A primary button's top on a screen with the tab bar. */
export const TABBED = TAB_TOP - 16 - 48
export const RIGHT = CONTENT_X + CONTENT_W
export const INK = tok('button.primary.fill') as string
export const MUTED = tok('color.mediumGrey') as string
export const SOFT = tok('color.lightGrey') as string
export const ERROR = tok('color.error') as string
export const ACCENT = tok('color.primary') as string
export const SYS = 'system-ui, sans-serif'
/** §6.2: K1 to K4 sit under My Agent or the community screen, with the tab bar; so do the Approval devices frames of Flows A, C and F. */
export const ON_TABS = 'myAgent' as const
export const NO_TABS = 'opens over the tabs from the scanner or the paste, as K5 to K8 do (§6.2).'
export const BACK_ONLY = 'a back arrow only, as K5 to K8 have (§6.2).'
export const PUSHED = 'pushed above the tabs, as the other screens of this flow are.'
export const TAB_ASSUMED = 'which tab is lit depends on how the community screen was reached (My Agent, or a community card in Wallet).'

// ---------------------------------------------------------------- shared words (the plan's, §6.1, or D29's)
export const AD = 'Approval devices'
export const INTRO = "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards."
export const HINT = 'Paying on this phone? On the website, press and hold "Open it in your wallet", choose Copy link, then tap Paste a payment link.'
export const LOST = 'Lost a phone? Remove it on Riverside FC\'s website, under "Your approval devices".'
/** C0 in a community's Payments section: it opens that community's F1 (D29 answer 14). */
export const LOST_F1 = 'Lost a phone? See all your approval devices.'
/** K5a's warning (§6.1 B3). */
export const WARN = "Who answers for spending on a shared card isn't settled yet. Approve only payments you started."
/** B3s's warning (D29 B1, as read with the plan lane). */
export const WARN_B3S = "Who answers for spending on a shared card isn't settled yet. Approve only payments you or your agent should be making."
export const K6 = 'Approved. Go back to the website and press "I approved it — continue" within 5 minutes.'
/** A1l and B2l without the date (D29 answer 24). */
export const A1L = 'This phone stopped approving your Riverside FC payments, because the Face ID or fingerprints on it changed. Add it again.'
export const FREEZE = "Ask Riverside FC's administrators to freeze the card."
export const AGENT = 'Research helper'
export const KEY = 'did:key:z6Mk…4f2Q'

// ---------------------------------------------------------------- helpers
export const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }
export const chevron = (s: Screen, cy: number): void => { s.parts.push(`<path d="M${RIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`) }
/** A label/value pair, the plan's K5a style: muted label above the value. */
export const fact = (s: Screen, label: string, value: string, y: number): number => {
  const yy = s.label(label, y)
  return s.text(value, yy + 2, { lineHeight: 24 }) + 10
}
/** K5a's detail row: muted label on the left, the value on the right (or below, when long). */
export const factRow = (s: Screen, label: string, value: string, y: number, size = 16): number => {
  s.text(label, y, { size: size - 2, color: MUTED, width: 90 })
  const w = textWidth(value, size, true)
  const yy = w <= CONTENT_W - 100
    ? s.text(value, y, { size, bold: true, x: RIGHT - w, width: w + 2 })
    : s.text(value, y, { size, bold: true, x: CONTENT_X + 96, width: CONTENT_W - 96, lineHeight: Math.round(size * 1.3) })
  rule(s, yy + 8)
  return yy + 18
}
/** A warning band (the liability line, the notices' first line): tinted box in the error colour. */
export const band = (s: Screen, text: string, y: number, color = ERROR): number => {
  const lines = wrap(text, CONTENT_W - 28, 16).length + 0.4
  const h = Math.round(lines * 22 + 22)
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${color}" fill-opacity="0.10" stroke="${color}" stroke-width="1.5"/>`)
  s.text(text, y + 11, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22, color })
  return y + h + 14
}
/** A destructive main action, drawn in the error colour as K1c's is; `dim` while it works. */
export const destructive = (s: Screen, label: string, y: number, dimmed = false): number => {
  s.parts.push(
    `<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="48" rx="${tok('button.primary.radius')}" fill="${ERROR}"${dimmed ? ' fill-opacity="0.45"' : ''}/>`,
    `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 30}" font-size="18" font-weight="700" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`,
  )
  return y + 48
}
/** A secondary button drawn dimmed (off): the kit has none, so the outline and label at 35%. */
export const dimSecondary = (s: Screen, label: string, y: number): number => {
  s.parts.push(
    `<rect x="${CONTENT_X + 1}" y="${y + 1}" width="${CONTENT_W - 2}" height="58" rx="${tok('button.secondary.radius')}" fill="none" stroke="${INK}" stroke-opacity="0.35" stroke-width="2"/>`,
    `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 36}" font-size="18" font-weight="700" fill="${INK}" fill-opacity="0.35" text-anchor="middle">${esc(label)}</text>`,
  )
  return y + 60
}
export const deviceRow = (s: Screen, name: string, sub: string, y: number, remove: boolean): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 90 })
  if (remove) s.text('Remove', y + 2, { size: 16, bold: true, color: ERROR, x: RIGHT - textWidth('Remove', 16, true) - 2, width: 80 })
  const yy = s.text(sub, y + 26, { size: 14, color: MUTED, width: CONTENT_W - (remove ? 90 : 0) })
  rule(s, yy + 10)
  return yy + 22
}
export const sectionLabel = (s: Screen, text: string, y: number): number => s.text(text.toUpperCase(), y, { size: 13, bold: true, color: MUTED })
export const spinner = (s: Screen, cx: number, cy: number, track = SOFT, head = INK): void => {
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="${track}" stroke-width="5"/><path d="M${cx} ${cy - 22} a22 22 0 0 1 22 22" fill="none" stroke="${head}" stroke-width="5" stroke-linecap="round"/>`)
}
export const mark = (s: Screen, kind: 'tick' | 'wait' | 'query', cy: number): void => {
  const cx = CONTENT_X + CONTENT_W / 2
  if (kind === 'wait') return spinner(s, cx, cy)
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="${INK}" stroke-width="3"/>`)
  if (kind === 'tick') s.parts.push(`<path d="M${cx - 10} ${cy} l7 7 l13 -14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
  else s.parts.push(`<text x="${cx}" y="${cy + 9}" font-size="26" font-weight="700" fill="${INK}" text-anchor="middle">?</text>`)
}
export const clock = (s: Screen, y: number): number => {
  const cx = CONTENT_X + CONTENT_W / 2
  s.parts.push(`<circle cx="${cx}" cy="${y + 34}" r="30" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx} ${y + 16} v18 l12 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
  return y + 84
}
/** A card-like row (My Agent's rows in strip o1): bold title, muted line, chevron. */
export const boxRow = (s: Screen, title: string, sub: string, y: number, outline?: string): number => {
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="__H__" rx="10" fill="#FFFFFF" stroke="${outline ?? tok('card.border')}" stroke-width="${outline ? 2 : 1}"/>`)
  const at = s.parts.length - 1
  let yy = s.text(title, y + 12, { bold: true, x: CONTENT_X + 16, width: CONTENT_W - 60, lineHeight: 23 })
  yy = s.text(sub, yy + 4, { size: 15, color: MUTED, x: CONTENT_X + 16, width: CONTENT_W - 60, lineHeight: 20 })
  const h = yy + 14 - y
  s.parts[at] = s.parts[at].replace('__H__', String(h))
  s.parts.push(`<path d="M${RIGHT - 22} ${y + h / 2 - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`)
  return y + h + 12
}
/** C0's line in a community's Payments section, drawn as a link with a chevron, since it opens that community's F1. */
export const lostRow = (s: Screen, y: number): number => {
  const yy = s.text(LOST_F1, y, { size: 14, bold: true, color: ACCENT, width: CONTENT_W - 30, lineHeight: 18 })
  chevron(s, Math.round((y + yy) / 2) - 1)
  return yy
}
export const testBand = (s: Screen, y: number): number => {
  s.parts.push(`<rect x="${PX}" y="${y}" width="${PW}" height="40" fill="#EFE9DF"/>`)
  s.text('Test mode. No real money moves.', y + 10, { size: 16, bold: true })
  return y + 52
}
export const dim = (s: Screen): void => { s.parts.push(`<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" fill="#000000" fill-opacity="0.38"/>`) }
/** The iPhone system prompt (LocalAuthentication) with Keyring's title. */
export const iosPrompt = (s: Screen, title: string): void => {
  dim(s)
  const cx = PX + PW / 2, w = 210, h = 176, x = cx - w / 2, y = 300
  s.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#F2F2F2"/>`,
    `<g fill="none" stroke="#111111" stroke-width="3" stroke-linecap="round"><path d="M${cx - 26} ${y + 34} v-8 a8 8 0 0 1 8 -8 h8 M${cx + 26} ${y + 34} v-8 a8 8 0 0 0 -8 -8 h-8 M${cx - 26} ${y + 62} v8 a8 8 0 0 0 8 8 h8 M${cx + 26} ${y + 62} v8 a8 8 0 0 1 -8 8 h-8"/><path d="M${cx - 9} ${y + 38} v6 M${cx + 9} ${y + 38} v6 M${cx} ${y + 40} v12 h-4 M${cx - 9} ${y + 62} q9 7 18 0"/></g>`)
  s.text(title, y + 98, { size: 16, bold: true, x: x + 14, width: w - 28, anchor: 'middle', family: SYS, lineHeight: 21 })
  s.parts.push(`<line x1="${x}" y1="${y + h - 40}" x2="${x + w}" y2="${y + h - 40}" stroke="#C8C8C8"/>`)
  s.text('Cancel', y + h - 32, { size: 16, x, width: w, anchor: 'middle', family: SYS, color: '#0A64D8' })
}
/** Android's BiometricPrompt, a panel from the bottom, with Keyring's title. */
export const androidPrompt = (s: Screen, title: string, sub?: string): void => {
  dim(s)
  const y = 500
  s.parts.push(`<path d="M${PX} ${y + 24} a24 24 0 0 1 24 -24 h${PW - 48} a24 24 0 0 1 24 24 V${PY + PH} H${PX} Z" fill="#F7F2FA"/>`)
  let yy = s.text(title, y + 30, { size: 21, x: PX + 28, width: PW - 56, family: SYS, lineHeight: 26 })
  if (sub) yy = s.text(sub, yy + 8, { size: 15, x: PX + 28, width: PW - 56, family: SYS, color: '#555555' })
  const cx = PX + PW / 2, cy = yy + 70
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="34" fill="#E3DDEA"/>`,
    `<g fill="none" stroke="#4A3F6B" stroke-width="2.4" stroke-linecap="round">${[8, 14, 20].map((r) => `<path d="M${cx - r} ${cy + 6} a${r} ${r} 0 0 1 ${2 * r} 0"/>`).join('')}<path d="M${cx} ${cy - 2} v16"/></g>`)
  s.text('Cancel', cy + 62, { size: 16, x: PX + 28, width: 120, family: SYS, color: '#4A3F6B', bold: true })
}
/** A code to scan, drawn as a stand-in pattern. */
export const qr = (s: Screen, x: number, y: number, size: number): void => {
  s.parts.push(`<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="6" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>`)
  const c = size / 6
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3) % 4 < 2) s.parts.push(`<rect x="${x + c / 2 + i * c}" y="${y + c / 2 + j * c}" width="${c * 0.8}" height="${c * 0.8}" fill="${INK}"/>`)
}
/** The scanner: dark, the four corners, and a line under it. */
export const scanner = (s: Screen, line: string, busy = false): void => {
  s.parts.push(`<rect x="${PX}" y="${PY}" width="${PW}" height="${TAB_TOP - PY}" fill="#1E1E1E"/>`)
  const cx = PX + PW / 2, cy = 330
  s.parts.push(`<g fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round">${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<path d="M${cx + a * 110} ${cy + b * 80} v${b * 30} h${-a * 30}"/>`).join('')}</g>`)
  if (busy) spinner(s, cx, cy, '#555555', '#FFFFFF')
  s.text(line, cy + 140, { bold: true, color: '#FFFFFF', anchor: 'middle', lineHeight: 24 })
}
/** The community screen (VtiCommunity.tsx) down to its Payments section; the sections before it as grey bars. */
export const community = (s: Screen): number => {
  s.header('Riverside FC')
  let y = TOP - 6
  for (const name of ['Rooms', 'Directory']) {
    y = sectionLabel(s, name, y) + 8
    y = s.placeholder(y, [230, 160]) + 14
  }
  return sectionLabel(s, 'Payments', y + 4) + 10
}
/** K5a revised (§6.1 B3, §6.2): the warning first, the five details, the time left, Approve and Decline. */
export const k5a = (s: Screen, o: { amount?: string; seller?: string; sellerSub?: string; time?: string; timeBold?: boolean; prompt?: 'ios' | 'android'; promptTitle?: string } = {}): void => {
  s.header()
  let y = band(s, WARN, TOP - 10)
  y = s.text('Riverside FC asks', y, { size: 14, bold: true, color: MUTED }) + 4
  y = s.text('Approve a payment', y, { size: 22, bold: true }) + 4
  y = s.text(o.amount ?? 'Up to 40.00 USD', y, { size: 30, bold: true }) + 12
  y = factRow(s, 'Seller', o.seller ?? 'sportshop.example/kit/ball-5', y)
  if (o.sellerSub) { const w = textWidth(o.sellerSub, 13); y = s.text(o.sellerSub, y - 12, { size: 13, color: MUTED, x: RIGHT - w, width: w + 2 }) + 8 }
  y = factRow(s, 'Card', 'Club card · visa ···· 4242', y)
  y = factRow(s, 'Group', 'Under-10 coaches', y)
  y = s.text("The seller sets the price. Riverside FC pays only if it's no more than this.", y + 2, { size: 15, lineHeight: 20 }) + 8
  s.text(o.time ?? '2 min left', y, { size: 14, color: MUTED, bold: o.timeBold })
  const b = s.primaryButton('Approve', BOTTOM - 60)
  s.secondaryButton('Decline', b + 12)
  if (o.prompt === 'ios') iosPrompt(s, o.promptTitle ?? 'Approve with Face ID')
  if (o.prompt === 'android') androidPrompt(s, o.promptTitle ?? 'Approve with your fingerprint')
}
/**
 * K8a's form: the whole message in the error notice, then the buttons. With a header the frame is an Approval
 * devices (or Requests) frame on the tabs; with none it is a Flow B frame over the tabs, a back arrow only.
 */
export const notice = (file: string, title: string, header: string, msg: string, buttons: string[], notes: string[], extra?: string): Mockup => ({
  file, title,
  draw: (s) => {
    if (header) s.header(header); else s.header()
    let y = s.errorNotice(msg, TOP - 8)
    if (extra) s.text(extra, y + 16, { size: 16, lineHeight: 22, color: tok('color.text') as string })
    y = (header ? TABBED : BOTTOM) - (buttons.length - 1) * 60
    buttons.forEach((b, i) => { y = (i === 0 ? s.primaryButton(b, y) : s.secondaryButton(b, y)) + 12 })
    if (header) s.tabBar(ON_TABS)
  },
  omits: header ? undefined : { tabBar: NO_TABS, title: BACK_ONLY },
  notes,
})
/** K6's form: a mark and the message, centred, then the buttons. With a header, an Approval devices frame on the tabs. */
export const result = (file: string, title: string, msg: string, buttons: string[], notes: string[], o: { kind?: 'tick' | 'wait' | 'query'; sub?: string; header?: string } = {}): Mockup => ({
  file, title,
  draw: (s) => {
    if (o.header) s.header(o.header); else s.header()
    mark(s, o.kind ?? 'tick', TOP + 40)
    let y = s.text(msg, TOP + 84, { bold: true, anchor: 'middle', lineHeight: 26 })
    if (o.sub) y = s.text(o.sub, y + 20, { size: 16, anchor: 'middle', color: MUTED, lineHeight: 22 })
    y = (o.header ? TABBED : BOTTOM) - (buttons.length - 1) * 60
    buttons.forEach((b, i) => { y = (i === 0 ? s.primaryButton(b, y) : s.secondaryButton(b, y)) + 12 })
    if (o.header) s.tabBar(ON_TABS)
  },
  omits: o.header
    ? (buttons.length ? undefined : { primary: 'waiting: nothing to press.' })
    : (buttons.length ? { tabBar: NO_TABS, title: BACK_ONLY } : { tabBar: NO_TABS, title: BACK_ONLY, primary: 'waiting: nothing to press.' }),
  notes,
})
/** N1 (04): a phone was added that you didn't add; `extra` is the last-other-phone line (D29, security pass). */
export const drawN1 = (s: Screen, extra?: string): void => {
  s.header(AD)
  let y = band(s, 'A change you didn\'t make?', TOP)
  y = s.heading('A phone was added that can approve your payments', y) + 8
  y = factRow(s, 'At', 'Riverside FC', y)
  y = factRow(s, 'Device', `"Pixel 8" · ${KEY}`, y)
  y = factRow(s, 'When', 'Today 09:40', y)
  y = s.body(`If you didn't add it, someone else may control your account. ${FREEZE}`, y) + 10
  if (extra) s.text(extra, y, { size: 16, bold: true, color: ERROR, lineHeight: 22 })
  const b = s.primaryButton('Remove this phone', BOTTOM - 60)
  s.secondaryButton('I added it', b + 12)
}
/** "<frame>: <state> (agent pay <where it is decided>)" */
export const T = (frame: string, state: string, cite: string): string => `${frame}: ${state} (agent pay ${cite})`

// ---------------------------------------------------------------- 01 to 06: upstream's payments branch, as decided
/** A3s (01) and its words, shared with N1's frames. */
const PAY: Mockup[] = [
  {
    file: '01-a3s-approve-new-device.svg',
    title: T('A3s', 'approve a new approval device, on the phone that already approves', '§3.4; D29 rule, the scan'),
    draw: (s) => {
      s.header(AD)
      let y = s.text('Riverside FC asks', TOP, { size: 14, bold: true, color: MUTED })
      y = s.heading('Add a phone that can approve your payments?', y + 4) + 6
      y = s.body('Someone is adding a new approval device for your Riverside FC payments. Approve only if it\'s yours and you\'re adding it now.', y) + 10
      y = factRow(s, 'New device', 'Tessero Keyring — Pixel 8', y)
      y = factRow(s, 'Its key', KEY, y)
      y = s.text('Check that the key matches the one on your new phone.', y, { size: 16, bold: true, lineHeight: 21 }) + 12
      y = factRow(s, 'Started', 'Today 09:40 · 14 min left', y)
      band(s, 'If you didn\'t start this, tap Decline. Someone else may be using your account.', y)
      const b = s.primaryButton('Approve', BOTTOM - 60)
      s.secondaryButton('Decline', b + 12)
    },
    omits: { tabBar: PUSHED },
    notes: [
      'Opened only by scanning the code on the new phone\'s screen with this phone (D29 rule; A3q opens the scanner). Only a live approver answers it: never a passkey, never the phone being added (upstream payments branch).',
      'It names the new phone and its key, which the member checks against A3w, and is not a payment: no amount, card or seller. "Approve" asks for the biometric, as K5b does. The time left is the 15-minute hold.',
    ],
  },
  {
    file: '02-a3w-scan-with-other-phone.svg',
    title: T('A3w', 'the new phone, held: scan this code with your other phone', '§3.4, after A3f; D29 rules'),
    draw: (s) => {
      s.header(AD)
      let y = s.text('Approve this phone on your other phone', TOP - 6, { size: 22, bold: true, lineHeight: 27 }) + 8
      y = s.text('On the phone that already approves your Riverside FC payments, scan this code with Tessero Keyring. Then come back and tap "I approved it — continue".', y, { size: 16, lineHeight: 21 }) + 12
      qr(s, CONTENT_X + CONTENT_W / 2 - 60, y, 120)
      y = s.text('14 min left', y + 128, { size: 14, color: MUTED, anchor: 'middle' }) + 6
      y = factRow(s, 'Shows as', 'Tessero Keyring — Pixel 8', y + 4)
      s.text(`This phone's key: ${KEY}`, y, { size: 15, bold: true })
      const b = s.primaryButton('I approved it — continue', TABBED - 60)
      s.secondaryButton('Cancel', b + 12)
      s.tabBar(ON_TABS)
    },
    notes: [
      'Upstream payments branch: a later phone\'s enrol/finish is held 15 minutes until a live approver says yes. A held enrolment is approved only by scanning this code with a phone that already approves (D29 rule); the notice only points to it.',
      'Each tap of "I approved it — continue" sends the identical request once, never on a timer. At most five taps; the fifth held answer, or the hold\'s end, deletes the key and shows A3w-x (D29 rules). Still held: A3w-n. Approved: A4, or A5 after a payment code (D29 answer 9).',
    ],
  },
  {
    file: '03-a3c-wait-72-hours.svg',
    title: T('A3c', 'the 72-hour wait before a new approval device can be added', 'D29 B8; upstream payments branch'),
    draw: (s) => {
      s.header(AD)
      let y = clock(s, TOP + 6)
      y = s.heading('You can add a phone again on Fri 25 Dec at 09:40', y) + 8
      y = s.body('Every phone that approved your Riverside FC payments was removed on Tue 22 Dec at 09:40. To keep your cards safe, a new one can be added 72 hours later.', y) + 14
      s.text(`Didn't remove them yourself? ${FREEZE}`, y, { size: 16, bold: true, color: ERROR, lineHeight: 22 })
      s.primaryButton('Done', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: [
      'Upstream payments branch: enrol/start refuses with enrollmentCoolingOff and retryAfter, shown in the phone\'s own time zone; nothing is sent and no key is made. It starts when the last approver goes, by the member or by a key change (K0; after a key change, A3c in its keys-changed form).',
      'D29 B8: the member asks the administrators to freeze the card; this frame has no remove button. No reminder when the wait ends; the Payments section shows the date (D29 answer 29).',
    ],
  },
  {
    file: '04-n1-phone-added-you-didnt-add.svg',
    title: T('N1', "a notice: a phone was added that you didn't add", 'D29 B8; upstream payments branch'),
    draw: (s) => drawN1(s),
    omits: { tabBar: 'a notice screen over the app, pushed above the tabs.' },
    notes: [
      'Upstream payments branch: notices are pull only; Keyring reads them when the app opens, and a removed phone can still read for 30 days. Kinds: enrolled (N1), removed (N2, N3), enrollmentHeld (A3q).',
      'D29 B8: the words send the member to the administrators to freeze the card, and "Remove this phone" removes the added phone at Riverside FC (approvers/revoke signed as the member, as F2). When it is the last other phone, N1 adds a line (N1, last other phone).',
    ],
  },
  {
    file: '05-k0-key-change-warning.svg',
    title: T('K0', 'before a Keyring action that rewrites the keys: approval devices go, and the 72 hours start', 'D29 B10; upstream payments branch'),
    draw: (s) => {
      s.header(undefined, { placeholder: '<key change>', assumed: "the Keyring action that rewrites the identity's keys: each one shows this sheet first (D29 B10)." })
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('This removes your approval devices', y)
        yy = sh.text('After a key change, no phone can approve your payments at Riverside FC or Hill Choir. You can add one again after 72 hours.', yy + 6, { size: 17, lineHeight: 23 }) + 8
        yy = sh.text("On cards that ask your phone for every payment, you can't pay for those 72 hours.", yy, { size: 16, bold: true, color: ERROR, lineHeight: 22 }) + 8
        yy = sh.label('2 phones approve payments today.', yy) + 16
        yy = sh.primaryButton('Change keys anyway', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over the screen that changes keys.' },
    notes: [
      'D29 B10: Keyring warns with this sheet before any of its own actions that rewrite the identity\'s keys. A change made on the VTA side shows A3c after it, not this.',
      'Upstream payments branch: any change to the keys in the member\'s DID document removes every approver (removedBy keysChanged) and starts the 72 hours. A card set to ask for every payment cannot pay until then.',
    ],
  },
  {
    file: '06-b3s-approve-a-payment.svg',
    title: T('B3s', 'the one neutral sheet for a payment started by you or your agent', 'D29 B1'),
    draw: (s) => {
      s.header('Approve a payment')
      let y = band(s, WARN_B3S, TOP - 10)
      y = s.text('Started by you or your agent', y - 2, { size: 16, bold: true, lineHeight: 21 }) + 2
      y = s.text(`Sent to this phone by ${AGENT}`, y, { size: 15, color: MUTED, lineHeight: 20 }) + 8
      y = s.text('Riverside FC asks', y, { size: 14, bold: true, color: MUTED }) + 2
      y = s.text('Up to 40.00 USD', y, { size: 30, bold: true }) + 10
      y = factRow(s, 'Seller', 'sportshop.example/kit/ball-5', y)
      y = factRow(s, 'Card', 'Club card · visa ···· 4242', y)
      y = factRow(s, 'Group', 'Under-10 coaches', y)
      y = s.text("The seller sets the price. Riverside FC pays only if it's no more than this.", y + 2, { size: 15, lineHeight: 20 }) + 6
      s.text('2 min left', y, { size: 14, color: MUTED })
      const b = s.primaryButton('Approve', BOTTOM - 60)
      s.secondaryButton('Decline', b + 12)
    },
    omits: { tabBar: PUSHED },
    notes: [
      'D29 B1: an agent\'s payment is approved only from the Requests list (B3r0), over the agent\'s own signed-in connection, never from a notification link; this one sheet serves the member\'s and the agent\'s payments alike. Scan or paste stays for websites.',
      'The details show only here, not on the Requests row. "Approve" asks for the biometric (B3f). If the agent\'s consent interrupts it, the same live request resumes, never a new one (D29 rule).',
    ],
  },
]

// ---------------------------------------------------------------- 07 to 42: the frames §6.1 lists as not drawn
const F = (frame: string, state: string, cite = '§6.1'): string => T(frame, state, cite)
const ND: Mockup[] = [
  notice('07-a0n-no-lock.svg', F('A0n', 'no screen lock or biometric'), AD, 'To approve payments, this device needs a screen lock and Face ID or a fingerprint set up. Set them up in Settings, then come back.', ['Done'], ['Nothing is sent. On return from Settings, A1 checks again (§6.1 A0n).']),
  notice('08-a0n-cant-keep-key.svg', F('A0n', "a device that can't keep the key"), AD, "This device can't keep an approval key safely, so it can't approve payments. You can approve on another phone of yours: add it in Tessero Keyring there. Or, on a computer, add the VTI browser wallet on Riverside FC's website.", ['Done'], ['Nothing is sent. Whether a device can hold the key is the key store\'s answer (§3.3).']),
  notice('09-a1l-stopped-approving.svg', F('A1l', 'Face ID or fingerprints changed', '§6.1; D29 answer 24'), AD, A1L, ['Add this phone again'],
    ['Shown on K1b after a read of the key fails; the date is dropped, since the phone has no source for it (D29 answer 24). "Add this phone again" removes the old device at the community, then A3.']),
  notice('10-a3a-agent-no-longer-accepts.svg', F('A3a', 'the agent no longer accepts this phone'), AD, 'Your agent no longer accepts this phone. Nothing was sent. Reconnect this phone to your agent in My Agent.', ['Done'], ['Nothing is sent; the agent is held. The key store\'s held answer shows these words too (D29 answer 23).']),
  notice('11-a3e-cant-reach-agent.svg', F('A3e', "can't reach the agent", '§6.1; D29 answer 11'), AD, "Tessero Keyring couldn't reach your agent. Nothing was added. Try again.", ['Try again'], ['Only when the phone is online and the agent failed; a phone with no connection shows A3o first (D29 answer 11).']),
  notice('12-a3g-cant-reach-community.svg', F('A3g', "can't reach the community", '§6.1; D29 answer 11'), AD, "Tessero Keyring couldn't reach Riverside FC. Nothing was added. Try again.", ['Try again'], ['Only when the phone is online and the community failed; a phone with no connection shows A3o first (D29 answer 11).']),
  notice('13-a3h-agent-didnt-answer.svg', F('A3h', "the agent didn't answer"), AD, "Your agent didn't answer. Check your connection, then try again.", ['Try again', 'Done'], ['"Try again" reopens the agent session, as My Agent\'s does (§6.1 A3h).']),
  notice('14-a4e-not-added.svg', F('A4e', "the community didn't add this phone"), AD, "Riverside FC didn't add this phone. Try again.", ['Done'], ['The key is deleted (§6.1 A4e).']),
  result('15-a5-added-from-a-scan.svg', F('A5', 'added after a scan', '§6.1; D29 answer 9'), 'This phone now approves your Riverside FC payments. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'],
    ['The scanned payment code is not reused. A later phone reaches A5 after A3w, once a tap of "I approved it — continue" binds it; the code scanned before the wait is dropped (D29 answer 9).'], { header: AD }),
  {
    file: '16-b0p-paste-a-payment-link.svg',
    title: F('B0p', 'Paste a payment link'),
    draw: (s) => {
      s.header(AD)
      const y = s.body(INTRO, TOP) + 16
      deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true)
      s.primaryButton('Paste a payment link', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['The Payments section\'s button, or the scanner\'s own Paste a link screen. It reads the clipboard once and routes the text as a scan (§3.8). Its place at the foot of this screen is a layout choice of this drawing.'],
  },
  notice('17-b0e-not-a-payment-link.svg', F('B0e', 'not a payment link'), '', "That isn't a payment link. Copy the link from the website first.", ['Done'], ['Nothing is sent.']),
  notice('18-b0x-link-from-another-app.svg', F('B0x', 'a payment link from another app'), '', 'Tessero Keyring doesn\'t open payment links from other apps. If you started this payment, scan its code in Tessero Keyring, or copy the link and tap "Paste a payment link".', ['Done'], ['Refused before any request (§3.8). The code is not spent, so scanning or pasting it still works. An enrolment link has its own refusal, B0x-e.']),
  notice('19-b2l-stopped-approving.svg', F('B2l', 'stopped approving, after a scan', '§6.1; D29 answer 24'), '', A1L, ['Add this phone again', 'Done'], ['Nothing is sent. No date, as A1l (D29 answer 24).']),
  notice('20-b2b-doesnt-match.svg', F('B2b', "the request doesn't match the payment"), '', "This request doesn't match the payment. Nothing was approved.", ['Done'], ['Nothing is sent.']),
  notice('21-b2v-cant-confirm.svg', F('B2v', "can't confirm the request is from the community", '§6.1; D29 answer 12'), '', "Tessero Keyring couldn't confirm this request is from Riverside FC. Nothing was approved.", ['Done'], ['Nothing is sent. It speaks as Tessero Keyring, as every other frame does (D29 answer 12).']),
  notice('22-b2r-already-opened.svg', F('B2r', 'the code was already opened'), '', 'This code was already opened. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], ['Nothing is sent.']),
  notice('23-b3a-agent-no-longer-accepts.svg', F('B3a', 'the agent no longer accepts this phone'), '', 'Your agent no longer accepts this phone. Nothing was approved. Reconnect this phone to your agent in My Agent.', ['Done'], ['Nothing is sent; the agent is held. The key store\'s held answer shows these words too (D29 answer 23).']),
  notice('24-b3e-cant-reach-agent.svg', F('B3e', "can't reach the agent", '§6.1; D29 answer 11'), '', "Tessero Keyring couldn't reach your agent. Nothing was approved. Try again.", ['Try again'], ['Only when the phone is online and the agent failed; with no connection, B2o first (D29 answer 11).']),
  notice('25-b3g-cant-reach-community.svg', F('B3g', "can't reach the community", '§6.1; D29 answer 11'), '', "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again.", ['Try again'], ['Only when the phone is online and the community failed; with no connection, B2o first (D29 answer 11).']),
  notice('26-b3h-agent-didnt-answer.svg', F('B3h', "the agent didn't answer"), '', "Your agent didn't answer. Check your connection, then try again. Nothing was approved.", ['Try again', 'Done'], ['"Try again" while the code still works, else K8a (§6.1 B3h).']),
  notice('27-b3u-agent-needs-update.svg', F('B3u', 'the agent needs an update'), '', 'Your agent needs an update before it can approve payments. Nothing was sent.', ['Done'], ['Nothing is sent.']),
  notice('28-b3r-expired.svg', F('B3r', 'refused as expired (also B2x, K8a)'), '', 'This code has expired. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], ['The community refused the approval. The same words and layout serve B2x (K8a), a code that expired before the approval was sent.']),
  notice('29-b3r-cant-approve.svg', F('B3r', "refused: can't approve"), '', 'This phone can\'t approve at Riverside FC any more: it was removed there, or you are no longer a member. Nothing was paid. If you are still a member, add it again, then press "I approved it — continue" on the website.', ['Add this phone', 'Done'], ['The community answered approverNotBound; the local record is dropped. Done closes it, for a member who was removed from the community.']),
  notice('30-b3r-invalid.svg', F('B3r', 'refused as invalid'), '', 'Riverside FC didn\'t accept this approval. Nothing was paid. Go back to the website and press "I approved it — continue" to get a new code.', ['Done'], ['The community refused the approval.']),
  result('31-b4w-waiting-to-pay.svg', F('B4w', 'waiting for the community to pay, the instruction kept', '§6.1; D29 rule'), K6, [],
    ['K6\'s words stay above the waiting line, since the member still presses "I approved it — continue" on the website. On return to Keyring within the 5 minutes, the status is read once and shows B4p, B4n or this; never in the background (D29 rule). After 5 minutes, B4w-x.'], { kind: 'wait', sub: 'Waiting for Riverside FC to pay…' }),
  result('32-b4p-paid.svg', F('B4p', 'paid'), 'Paid.', ['Done'], ['From the community\'s status.']),
  result('33-b4n-not-paid.svg', F('B4n', 'not paid'), 'Not paid. Nothing was charged.', ['Done'], ['From the community\'s status. It also corrects a K6 shown after removal from the group (D29 B9).']),
  {
    file: '34-c0-lost-a-phone.svg',
    title: F('C0', 'Lost a phone?, in a community\'s Payments section', '§6.1; D29 answer 14'),
    draw: (s) => {
      let y = community(s)
      y = s.primaryButton('Add this phone', y) + 18
      y = s.text(HINT, y, { size: 14, color: MUTED, lineHeight: 18 }) + 8
      y = s.secondaryButton('Paste a payment link', y) + 16
      lostRow(s, y)
      s.tabBar(ON_TABS, { assumed: TAB_ASSUMED })
    },
    notes: ['The line in each community\'s Payments section, last, as stories 06 draws that section; it opens that community\'s F1 (D29 answer 14). Approval devices across communities (K1b, stories 05) keeps "Lost a phone? Remove it on that community\'s website, under "Your approval devices"."'],
  },
  notice('35-c2e-didnt-remove.svg', F('C2e', "the community didn't remove this phone"), AD, "Riverside FC didn't remove this phone. Try again.", ['Try again'], ['The key is kept.']),
  {
    file: '36-e1-developer-switch.svg',
    title: F('E1', 'the Agent payments (test) switch'),
    draw: (s) => {
      s.header('Developer options')
      let y = s.placeholder(TOP, [200, 120]) + 18
      y = s.placeholder(y, [180, 140]) + 18
      s.text('Agent payments (test)', y + 8, { bold: true, width: CONTENT_W - 60 })
      const x = RIGHT - 44
      s.parts.push(`<rect x="${x}" y="${y + 6}" width="44" height="26" rx="13" fill="${SOFT}"/>`, `<ellipse cx="${x + 13}" cy="${y + 19}" rx="10" ry="10" fill="#FFFFFF"/>`)
    },
    omits: { tabBar: 'the existing Developer options screen, which opens from Settings over the tabs.', primary: 'the new row is a switch; the screen has no main action.' },
    notes: ['Off. The grey bars stand for the existing rows. Turning it on shows the Payments entries (E2).'],
  },
  {
    file: '37-f1-phones-that-approve.svg',
    title: F('F1', 'the phones that approve', '§6.1; D29 answer 19'),
    draw: (s) => {
      s.header(AD)
      let y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 14
      y = deviceRow(s, 'This phone', 'added 18 Dec · last used 19 Dec', y, false)
      deviceRow(s, 'Tessero Keyring — Pixel 8', 'added 12 Dec · never used', y, true)
      s.tabBar(ON_TABS)
    },
    omits: { primary: 'a list; "Remove" is on each other phone.' },
    notes: ['Read from the community\'s approver list. Each row shows the label as the device sent it, then "last used <date>" or "never used" (D29 answer 19). The two-line layout is this drawing\'s.'],
  },
  {
    file: '38-f2-remove-other-phone.svg',
    title: F('F2', 'remove another phone'),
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
    notes: ['"Remove" sends the community\'s approver revoke for that phone, signed as the member.'],
  },
  {
    file: '39-f3-list-after-remove.svg',
    title: F('F3', 'the list without that phone'),
    draw: (s) => {
      s.header(AD)
      const y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 14
      deviceRow(s, 'This phone', 'added 18 Dec · last used 19 Dec', y, false)
      s.tabBar(ON_TABS)
    },
    omits: { primary: 'a list; nothing to press.' },
    notes: ['F1 after the removal, in F1\'s row form (D29 answer 19).'],
  },
  notice('40-f2e-didnt-remove.svg', F('F2e', "the community didn't remove it"), AD, "Riverside FC didn't remove it. Try again.", ['Try again'], ['Back to F2.']),
  {
    file: '41-g1-what-i-approved.svg',
    title: F('G1', 'What I approved: one list across communities (stretch)', '§6.1; D29 B2'),
    draw: (s) => {
      s.header('What I approved')
      let y = TOP
      for (const [c, line] of [['Riverside FC', 'sportshop.example · up to 40.00 USD · 18 Dec 14:03'], ['Hill Choir', 'printshop.example · up to 12.00 USD · 16 Dec 10:20']]) {
        y = s.text(c, y, { bold: true })
        y = s.text(line, y + 4, { size: 16, color: MUTED, lineHeight: 22 }) + 10
        rule(s, y)
        y += 14
      }
    },
    omits: { tabBar: 'G1 is stretch (appendix) and its place is not in §6.2; not one of K1 to K4.', primary: 'a list; nothing to press.' },
    notes: ['D29 B2: one list across communities, each row naming its community; opened from a community\'s screen it shows only that community\'s rows. Read from the phone\'s own record of approvals. The row words are the plan\'s assumed ones (§6.1 G1).'],
  },
  {
    file: '42-g2-waiting-notice.svg',
    title: F('G2', 'a waiting notice (stretch)'),
    draw: (s) => {
      s.header('')
      s.parts.push(`<rect x="${CONTENT_X}" y="${TOP - 70}" width="${CONTENT_W}" height="96" rx="14" fill="#FFFFFF" stroke="${SOFT}" stroke-width="1.5"/>`)
      s.text('A payment at Riverside FC is waiting for your approval.', TOP - 56, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22 })
      s.primaryButton('Open', BOTTOM)
    },
    omits: { tabBar: 'a system notice over whatever is open.' },
    notes: ['Waits on the community being able to tell the phone, and on the push plan (§6.1 G2). The plan marks these words as assumed. "Open" opens B2.'],
  },
]

export const MOCKUPS: Mockup[] = [...PAY, ...ND]

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  writeMockups(path.dirname(fileURLToPath(import.meta.url)), MOCKUPS)
  console.log(`${MOCKUPS.length} mockups → ${path.dirname(fileURLToPath(import.meta.url))}`)
}
