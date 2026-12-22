// PROPOSED mockups for agent-payments-plan.md, story by story: the gaps the companion 2026-12-22-al lists under
// "Story by story: gaps (PROPOSED)". Mocks only, every screen a proposal for agreement, not a decision.
// NN-*.svg here (S01 to S60 in the companion): Keyring frames, drawn with scripts/plans/mockup-kit.
// ../../web/NN-*.svg (W01 to W03): the community's website, plain web frames, 1440x900, SVG 1.1 presentation subset.
// Words the plan has are verbatim; every other word is PROPOSED and listed in the companion. Regenerate after any
// change here or to the tokens:
//   node --experimental-strip-types docs/plans/agent-payments-plan/proposed/stories/screens/stories.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/agent-payments-plan/proposed/stories/screens
// Drawn with the mockup kit's Tessero theme as of 38418c72b (tokens 082db246125f). This branch's kit draws with other
// colours and fonts (brands/tessero has no mockup-tokens.mjs here), so these pictures sit outside a mockups/ folder, which
// check-plans.ts would compare with the branch's tokens. To regenerate, check out kit.ts and tokens.ts from 38418c72b in
// scripts/plans/mockup-kit, run the commands above, delete the sheet.manifest.json the sheet writes, and restore both.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, TAB_TOP, textWidth, type Mockup, type Screen, writeMockups } from '../../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../../scripts/plans/mockup-kit/tokens.ts'

const OUT = path.dirname(fileURLToPath(import.meta.url))
const PX = 20, PY = 20, PW = 360, PH = 780
const TOP = HEADER_BOTTOM + 24
const BOTTOM = 800 - 34 - 64
const TABBED = TAB_TOP - 16 - 48 // a primary button's top on a screen with the tab bar
const RIGHT = CONTENT_X + CONTENT_W
const INK = tok('button.primary.fill') as string
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const ERROR = tok('color.error') as string
const ACCENT = tok('color.primary') as string
const SYS = 'system-ui, sans-serif'
const NO_TABS = 'opens over the tabs, as K5 to K8 and the new Flow B frames do (§6.2).'
/** §6.2: K1 to K4 sit under My Agent or the community screen, with the tab bar; so do the Approval devices frames of Flows A, C and F. */
const ON_TABS = 'myAgent' as const
const AD = 'Approval devices'
const INTRO = "This phone can approve payments you start on a community's website. It approves only your own payments with that community's cards."
const HINT = 'Paying on this phone? On the website, press and hold "Open it in your wallet", choose Copy link, then tap Paste a payment link.'
const LOST = 'Lost a phone? Remove it on Riverside FC\'s website, under "Your approval devices".'
const WARN = "Who answers for spending on a shared card isn't settled yet. Approve only payments you started."
const K6 = 'Approved. Go back to the website and press "I approved it — continue" within 5 minutes.'
const A1L = 'This phone stopped approving your Riverside FC payments on 18 Dec, because the Face ID or fingerprints on it changed. Add it again.'

// ---------------------------------------------------------------- helpers, copied from proposed/screens/mockups.ts and extended
const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }
const chevron = (s: Screen, cy: number): void => { s.parts.push(`<path d="M${RIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`) }
const band = (s: Screen, text: string, y: number, color = ERROR): number => {
  const lines = Math.ceil(textWidth(text, 16) / (CONTENT_W - 28)) + 0.4
  const h = Math.round(lines * 22 + 22)
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${color}" fill-opacity="0.10" stroke="${color}" stroke-width="1.5"/>`)
  s.text(text, y + 11, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22, color })
  return y + h + 14
}
const destructive = (s: Screen, label: string, y: number, dim = false): number => {
  s.parts.push(
    `<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="48" rx="${tok('button.primary.radius')}" fill="${ERROR}"${dim ? ' fill-opacity="0.45"' : ''}/>`,
    `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 30}" font-size="18" font-weight="700" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`,
  )
  return y + 48
}
const deviceRow = (s: Screen, name: string, sub: string, y: number, remove: boolean): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 90 })
  if (remove) s.text('Remove', y + 2, { size: 16, bold: true, color: ERROR, x: RIGHT - textWidth('Remove', 16, true) - 2, width: 80 })
  const yy = s.text(sub, y + 26, { size: 14, color: MUTED, width: CONTENT_W - (remove ? 90 : 0) })
  rule(s, yy + 10)
  return yy + 22
}
/** K5a's detail row: muted label on the left, the value on the right (or below, when long). */
const factRow = (s: Screen, label: string, value: string, y: number, size = 16): number => {
  s.text(label, y, { size: size - 2, color: MUTED, width: 90 })
  const w = textWidth(value, size, true)
  let yy: number
  if (w <= CONTENT_W - 100) yy = s.text(value, y, { size, bold: true, x: RIGHT - w, width: w + 2 })
  else yy = s.text(value, y, { size, bold: true, x: CONTENT_X + 96, width: CONTENT_W - 96, lineHeight: Math.round(size * 1.3) })
  rule(s, yy + 8)
  return yy + 18
}
const sectionLabel = (s: Screen, text: string, y: number): number => s.text(text.toUpperCase(), y, { size: 13, bold: true, color: MUTED })
const spinner = (s: Screen, cx: number, cy: number): void => {
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="${SOFT}" stroke-width="5"/><path d="M${cx} ${cy - 22} a22 22 0 0 1 22 22" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`)
}
const mark = (s: Screen, kind: 'tick' | 'wait' | 'query', cy: number): void => {
  const cx = CONTENT_X + CONTENT_W / 2
  if (kind === 'wait') return spinner(s, cx, cy)
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="${INK}" stroke-width="3"/>`)
  if (kind === 'tick') s.parts.push(`<path d="M${cx - 10} ${cy} l7 7 l13 -14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
  else s.parts.push(`<text x="${cx}" y="${cy + 9}" font-size="26" font-weight="700" fill="${INK}" text-anchor="middle">?</text>`)
}
/** A card-like row (My Agent's rows in strip o1): bold title, muted line, chevron. */
const boxRow = (s: Screen, title: string, sub: string, y: number, outline?: string): number => {
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="__H__" rx="10" fill="#FFFFFF" stroke="${outline ?? tok('card.border')}" stroke-width="${outline ? 2 : 1}"/>`)
  const at = s.parts.length - 1
  let yy = s.text(title, y + 12, { bold: true, x: CONTENT_X + 16, width: CONTENT_W - 60, lineHeight: 23 })
  yy = s.text(sub, yy + 4, { size: 15, color: MUTED, x: CONTENT_X + 16, width: CONTENT_W - 60, lineHeight: 20 })
  const h = yy + 14 - y
  s.parts[at] = s.parts[at].replace('__H__', String(h))
  s.parts.push(`<path d="M${RIGHT - 22} ${y + h / 2 - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`)
  return y + h + 12
}
const testBand = (s: Screen, y: number): number => {
  s.parts.push(`<rect x="${PX}" y="${y}" width="${PW}" height="40" fill="#EFE9DF"/>`)
  s.text('Test mode. No real money moves.', y + 10, { size: 16, bold: true })
  return y + 52
}
const dim = (s: Screen): void => { s.parts.push(`<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" fill="#000000" fill-opacity="0.38"/>`) }
/** The iPhone system prompt (LocalAuthentication) with Keyring's title. */
const iosPrompt = (s: Screen, title: string): void => {
  dim(s)
  const cx = PX + PW / 2, w = 210, h = 176, x = cx - w / 2, y = 300
  s.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#F2F2F2"/>`,
    `<g fill="none" stroke="#111111" stroke-width="3" stroke-linecap="round"><path d="M${cx - 26} ${y + 34} v-8 a8 8 0 0 1 8 -8 h8 M${cx + 26} ${y + 34} v-8 a8 8 0 0 0 -8 -8 h-8 M${cx - 26} ${y + 62} v8 a8 8 0 0 0 8 8 h8 M${cx + 26} ${y + 62} v8 a8 8 0 0 1 -8 8 h-8"/><path d="M${cx - 9} ${y + 38} v6 M${cx + 9} ${y + 38} v6 M${cx} ${y + 40} v12 h-4 M${cx - 9} ${y + 62} q9 7 18 0"/></g>`)
  s.text(title, y + 98, { size: 16, bold: true, x: x + 14, width: w - 28, anchor: 'middle', family: SYS, lineHeight: 21 })
  s.parts.push(`<line x1="${x}" y1="${y + h - 40}" x2="${x + w}" y2="${y + h - 40}" stroke="#C8C8C8"/>`)
  s.text('Cancel', y + h - 32, { size: 16, x, width: w, anchor: 'middle', family: SYS, color: '#0A64D8' })
}
/** Android's BiometricPrompt, a panel from the bottom, with Keyring's title. */
const androidPrompt = (s: Screen, title: string, sub?: string): void => {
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
/** K8a's form: the whole message in the error notice, then the buttons. */
const notice = (file: string, title: string, header: string, msg: string, buttons: string[], notes: string[], extra?: string): Mockup => ({
  file, title,
  draw: (s) => {
    if (header) s.header(header); else s.header()
    let y = s.errorNotice(msg, TOP - 8)
    if (extra) s.text(extra, y + 16, { size: 16, lineHeight: 22, color: tok('color.text') as string })
    y = (header ? TABBED : BOTTOM) - (buttons.length - 1) * 60
    buttons.forEach((b, i) => { y = (i === 0 ? s.primaryButton(b, y) : s.secondaryButton(b, y)) + 12 })
    if (header) s.tabBar(ON_TABS)
  },
  // An Approval devices frame (a header) sits on the tabs, as K1 to K4 do; a Flow B frame (a back arrow only) opens over them.
  omits: header ? undefined : { tabBar: NO_TABS, title: 'a back arrow only, as K5 to K8 have.' },
  notes,
})
/** K6's form: a mark and the message, centred, then the buttons. */
const result = (file: string, title: string, msg: string, buttons: string[], notes: string[], kind: 'tick' | 'wait' | 'query' = 'tick', sub?: string): Mockup => ({
  file, title,
  draw: (s) => {
    s.header()
    mark(s, kind, TOP + 40)
    let y = s.text(msg, TOP + 84, { bold: true, anchor: 'middle', lineHeight: 26 })
    if (sub) {
      const cx = CONTENT_X + CONTENT_W / 2
      if (kind === 'wait') { /* spinner already drawn above */ }
      y = s.text(sub, y + 20, { size: 16, anchor: 'middle', color: MUTED, lineHeight: 22 })
      void cx
    }
    y = BOTTOM - (buttons.length - 1) * 60
    buttons.forEach((b, i) => { y = (i === 0 ? s.primaryButton(b, y) : s.secondaryButton(b, y)) + 12 })
  },
  omits: buttons.length ? { tabBar: NO_TABS, title: 'a back arrow only, as K6 has.' } : { tabBar: NO_TABS, title: 'a back arrow only, as K6 has.', primary: 'waiting: nothing to press.' },
  notes,
})
/** K5a, revised (§6.1 B3, §6.2): the warning first, then the five details, the time left, Approve and Decline. */
const k5a = (s: Screen, o: { amount?: string; seller?: string; sellerSub?: string; group?: string; prompt?: 'ios' | 'android'; noButtons?: boolean } = {}): void => {
  s.header()
  let y = band(s, WARN, TOP - 10)
  y = s.text('Riverside FC asks', y, { size: 14, bold: true, color: MUTED }) + 4
  y = s.text('Approve a payment', y, { size: 22, bold: true }) + 4
  y = s.text(o.amount ?? 'Up to 40.00 USD', y, { size: 30, bold: true }) + 12
  y = factRow(s, 'Seller', o.seller ?? 'sportshop.example/kit/ball-5', y)
  if (o.sellerSub) { const w = textWidth(o.sellerSub, 13); y = s.text(o.sellerSub, y - 12, { size: 13, color: MUTED, x: RIGHT - w, width: w + 2 }) + 8 }
  y = factRow(s, 'Card', 'Club card · visa ···· 4242', y)
  y = factRow(s, 'Group', o.group ?? 'Under-10 coaches', y)
  y = s.text("The seller sets the price. Riverside FC pays only if it's no more than this.", y + 2, { size: 15, lineHeight: 20 }) + 8
  s.text('2 min left', y, { size: 14, color: MUTED })
  if (!o.noButtons) {
    const b = s.primaryButton('Approve', BOTTOM - 60)
    s.secondaryButton('Decline', b + 12)
  }
  if (o.prompt === 'ios') iosPrompt(s, 'Approve with Face ID')
  if (o.prompt === 'android') androidPrompt(s, 'Approve with your fingerprint')
}
/** The community screen (VtiCommunity.tsx) down to its Payments section; the sections before it as grey bars. */
const community = (s: Screen): number => {
  s.header('Riverside FC')
  let y = TOP - 6
  for (const name of ['Rooms', 'Directory']) {
    y = sectionLabel(s, name, y) + 8
    y = s.placeholder(y, [230, 160]) + 14
  }
  return sectionLabel(s, 'Payments', y + 4) + 10
}
const TAB_ASSUMED = 'which tab is lit depends on how the community screen was reached (My Agent, or a community card in Wallet).'
const T = (n: string, frame: string, state: string, story: string): string => `PROPOSED · S${n} ${frame}: ${state} (agent pay gap, ${story})`
const TU = (n: string, frame: string, state: string, story: string): string => `PROPOSED · S${n} ${frame}: ${state} (agent pay gap, upstream payments branch, ${story})`

// ---------------------------------------------------------------- the Keyring gap drawings
const M: Mockup[] = [
  {
    file: '01-e1-switch-killed.svg', title: T('01', 'E1', 'the switch when the release kill is on', 'US-1'),
    draw: (s) => {
      s.header('Developer options')
      let y = s.placeholder(TOP, [200, 120]) + 18
      y = s.placeholder(y, [180, 140]) + 22
      s.text('Agent payments (test)', y + 4, { bold: true, color: MUTED, width: CONTENT_W - 60 })
      const x = RIGHT - 44
      s.parts.push(`<rect x="${x}" y="${y + 4}" width="44" height="26" rx="13" fill="${SOFT}" fill-opacity="0.6"/>`, `<ellipse cx="${x + 13}" cy="${y + 17}" rx="10" ry="10" fill="#FFFFFF"/>`)
      s.label('Turned off in this version of the app.', y + 34)
    },
    omits: { tabBar: 'Developer options is pushed from Settings, as E1 (36) draws it.', primary: 'the row is a switch; the screen has no main action.' },
    notes: ['The release kill wins over the setting (§3.1), but E1 never shows that state. Recommended: the row stays, greyed and off, with one line. Words PROPOSED.', 'QUESTION: hide the row instead?'],
  },
  {
    file: '02-e1-turn-off.svg', title: T('02', 'E1', 'turning the switch off while this phone is an approval device', 'US-1'),
    draw: (s) => {
      s.header('Developer options')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Turn off agent payments?', y)
        yy = sh.text('This phone stays an approval device at Riverside FC. To remove it, use Riverside FC\'s website, under "Your approval devices".', yy + 6, { size: 17, lineHeight: 23 }) + 18
        yy = sh.primaryButton('Turn off', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over Developer options.' },
    notes: ['§9: turning it off hides the screens; enrolled approvers stay at the community until removed. Nothing tells the member. Recommended: this sheet, only when the phone is a device somewhere. Words PROPOSED except "Your approval devices".', 'QUESTION: confirm, or turn off silently?'],
  },
  {
    file: '03-e2-my-agent-payments.svg', title: T('03', 'E2', 'My Agent with the Payments row before the own card', 'US-1, US-35'),
    draw: (s) => {
      s.header('Your agent')
      let y = s.placeholder(TOP, [220]) + 16
      y = boxRow(s, 'Requests', 'Nothing waiting', y)
      y = boxRow(s, 'Payments', 'Approval devices · Riverside FC', y, ACCENT)
      y = s.placeholder(y + 6, [250]) + 14
      s.placeholder(y, [200])
      s.tabBar('myAgent')
    },
    omits: { primary: 'a menu of rows, as strip o1 left.' },
    notes: ['E2 points at strip o1 left, whose row says "Not set up" and opens the own-card page (o1 right, step 7.7). Until that is built the row opens "Approval devices" (US-35). The outlined row is the change; its second line is PROPOSED.', 'QUESTION: what does the row say before any community?'],
  },
  {
    file: '04-a1-approval-devices-revised.svg', title: T('04', 'A1 / C1 (K1a, K1b revised)', 'Approval devices with the hint, the paste and Lost a phone', 'US-2, US-13, US-14'),
    draw: (s) => {
      s.header(AD)
      let y = s.text(INTRO, TOP - 8, { size: 16, lineHeight: 21 }) + 12
      y = deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true)
      y = deviceRow(s, 'Hill Choir', 'This phone · added by an invitation', y, false) + 2
      y = s.text(HINT, y, { size: 14, color: MUTED, lineHeight: 18 }) + 10
      y = s.secondaryButton('Paste a payment link', y) + 10
      s.text(LOST, y, { size: 14, color: MUTED, lineHeight: 18 })
      s.primaryButton('Use this phone at a community', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['K1a and K1b revised (§6.2): the plan\'s words; the strip shows the old ones. The Hill Choir row is a record an invitation made: no Remove (§3.4). Its second line and the name are PROPOSED.', 'QUESTION: with two communities, which website does "Lost a phone?" name?'],
  },
  {
    file: '05-a1-community-payments-section.svg', title: T('05', 'A1 (community screen)', 'the Payments section before this phone is added', 'US-35, US-14, US-13'),
    draw: (s) => {
      let y = community(s)
      y = s.text(HINT, y, { size: 14, color: MUTED, lineHeight: 18 }) + 10
      y = s.primaryButton('Add this phone', y) + 10
      y = s.secondaryButton('Paste a payment link', y) + 10
      s.text(LOST, y, { size: 14, color: MUTED, lineHeight: 18 })
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: ['§6.2\'s primary entry, never drawn: a Payments section after Directory, for a member, while the switch is on. Its contents are the plan\'s; their order and the grey bars standing for the sections above are PROPOSED.', 'Once Flow F is built it adds "Approval devices" (step 7.6).'],
  },
  {
    file: '06-a2-no-communities.svg', title: T('06', 'A2', 'the member is in no community yet', 'US-2, US-17'),
    draw: (s) => {
      s.header('Which community?')
      s.body("You're not a member of any community yet. Join one, then add this phone there.", TOP)
      s.primaryButton('Done', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['A1 "lists the communities the member is in"; with none, the plan gives no state. Recommended: say so; nothing is sent. Words PROPOSED.', 'QUESTION: hide "Use this phone at a community" instead?'],
  },
  {
    file: '07-a2-which-community-revised.svg', title: T('07', 'A2 (K2 revised)', 'Which community? with real names', 'US-17'),
    draw: (s) => {
      s.header('Which community?')
      let y = TOP - 8
      for (const c of ['Riverside FC', 'Hill Choir']) {
        s.text(c, y + 10, { bold: true, width: CONTENT_W - 40 }); chevron(s, y + 22); rule(s, y + 46); y += 56
      }
      s.secondaryButton('Cancel', TABBED)
      s.tabBar('myAgent')
    },
    omits: { primary: 'K2\'s choice is a row; its only button is Cancel.' },
    notes: ['K2 revised: real community names, not the strip\'s placeholders (§6.2). "Hill Choir" is a PROPOSED example name.'],
  },
  {
    file: '08-a3-add-this-phone-revised.svg', title: T('08', 'A3 (K3a revised)', 'the warning first and what an approval device is', 'US-18, US-20, US-17'),
    draw: (s) => drawA3(s, 'Add this phone'),
    notes: ['K3a revised (§6.1 A3): the plan\'s words in its order. The strip has neither the warning nor "An approval device is…". {{biometric}} is Face ID here. Only the drawing is PROPOSED.'],
  },
  {
    file: '09-a3f-adding-face-id.svg', title: T('09', 'A3f (K3b revised)', 'Adding this phone, with the Face ID prompt', 'US-2, US-32'),
    draw: (s) => { drawA3(s, 'Adding this phone…'); iosPrompt(s, 'Approve with Face ID') },
    notes: ['K3b revised: the prompt titled "Approve with {{biometric}}", and "Adding this phone…" on the button behind it (§6.2). Only the drawing is PROPOSED.'],
  },
  {
    file: '10-a3f-android-two-prompts.svg', title: T('10', 'A3f (Android)', 'the first of two prompts when adding', 'US-31'),
    draw: (s) => { drawA3(s, 'Adding this phone…'); androidPrompt(s, 'Approve with your fingerprint', 'Adding this phone · 1 of 2') },
    notes: ['Android asks twice when adding: the seal, then the signature (§6.1 A3f). The plan titles the prompt but never says the member will be asked twice. The "1 of 2" line is PROPOSED.', 'QUESTION: same title both times?'],
  },
  notice('11-a0n-no-community.svg', T('11', 'A0n', 'from My Agent, before a community is picked', 'US-33'), AD,
    "This device can't keep an approval key safely, so it can't approve payments. You can approve on another phone of yours: add it in Tessero Keyring there. Or, on a computer, add the VTI browser wallet on your community's website.", ['Done'],
    ['A1 shows A0n before A2, so from My Agent no community is chosen yet and "Riverside FC\'s website" has nothing to name. Recommended: "your community\'s website" there (PROPOSED); the name from a community\'s screen.']),
  notice('12-a0n-open-settings.svg', T('12', 'A0n', 'no screen lock or biometric, with Open Settings', 'US-33'), AD,
    'To approve payments, this device needs a screen lock and Face ID or a fingerprint set up. Set them up in Settings, then come back.', ['Open Settings', 'Done'],
    ['The member "leaves for Settings", but A0n offers only Done. Recommended: "Open Settings" (PROPOSED) opens the phone\'s Settings; on return A1 checks again, as the plan says.']),
  notice('13-a1l-add-again-wait.svg', T('13', 'A1l', 'adding again when it is the only approval device', 'US-34'), AD, A1L, ['Add this phone again', 'Done'],
    ['"Add this phone again" removes the old device first (§3.3). Upstream\'s change (companion 2026-12-22, 03) starts 72 hours once the last one goes, and a later phone needs a live one to approve it, so US-34\'s one step ends in 03. Line below PROPOSED.', 'QUESTION for upstream: can a member replace an ended device with no wait?'],
    "It's your only approval device at Riverside FC, so adding it again means a 72-hour wait."),
  {
    file: '14-a1l-no-date.svg', title: T('14', 'A1l (community screen)', 'stopped approving, with no date', 'US-34'),
    draw: (s) => {
      let y = community(s)
      y = s.errorNotice('This phone stopped approving your Riverside FC payments, because the Face ID or fingerprints on it changed. Add it again.', y)
      s.primaryButton('Add this phone again', y + 16)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: ['The phone learns a key ended only when it reads it, which asks for Face ID (§3.3), so the section can\'t know before a read, and "on 18 Dec" has no source. Recommended: no date, shown after a failed read. PROPOSED.', 'QUESTION: what date did the plan mean?'],
  },
  {
    file: '15-a4b-five-devices.svg', title: T('15', 'A4b (K4b revised)', 'five devices already, before and after Flow F', 'US-9'),
    draw: (s) => {
      s.header(AD)
      let y = s.errorNotice('You have five approval devices at Riverside FC already. Remove one on Riverside FC\'s website, under "Your approval devices", then add this phone.', TOP - 8) + 14
      s.alternatives(y); s.text('Once Flow F is built', y + 6, { size: 12, bold: true, color: MUTED, family: SYS })
      y = s.errorNotice('You have five approval devices at Riverside FC already. Remove one under Approval devices, then add this phone.', y + 28)
      const b = s.primaryButton('Approval devices', TABBED - 60)
      s.secondaryButton('Done', b + 12)
      s.tabBar('myAgent')
    },
    notes: ['Above the dashed line, until Flow F is built (with Done only); below it, after. The later words "open F1" but name no control. Recommended: an "Approval devices" button (PROPOSED), shown once Flow F is built.'],
  },
  {
    file: '16-b0p-allow-paste.svg', title: T('16', 'B0p', "iPhone's paste permission", 'US-14'),
    draw: (s) => {
      s.header(AD)
      let y = s.text(INTRO, TOP - 8, { size: 16, lineHeight: 21 }) + 12
      y = deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true)
      s.primaryButton('Paste a payment link', TABBED)
      s.tabBar('myAgent')
      dim(s)
      const cx = PX + PW / 2, w = 270, x = cx - w / 2, yy = 300
      s.parts.push(`<rect x="${x}" y="${yy}" width="${w}" height="150" rx="14" fill="#F2F2F2"/>`)
      s.text('"Tessero Keyring" would like to paste from "Safari"', yy + 18, { size: 16, bold: true, x: x + 16, width: w - 32, anchor: 'middle', family: SYS, lineHeight: 21 })
      s.parts.push(`<line x1="${x}" y1="${yy + 106}" x2="${x + w}" y2="${yy + 106}" stroke="#C8C8C8"/><line x1="${cx}" y1="${yy + 106}" x2="${cx}" y2="${yy + 150}" stroke="#C8C8C8"/>`)
      s.text("Don't Allow Paste", yy + 116, { size: 14, x, width: w / 2, anchor: 'middle', family: SYS, color: '#0A64D8' })
      s.text('Allow Paste', yy + 116, { size: 14, bold: true, x: cx, width: w / 2, anchor: 'middle', family: SYS, color: '#0A64D8' })
    },
    notes: ['§3.8: on iPhone (iOS 16 and later) the system may ask to allow pasting; refusing leaves B0p with nothing read. Never drawn. The alert is the system\'s, its words iOS\'s own.'],
  },
  {
    file: '17-b2-reading.svg', title: T('17', 'B2', 'the scanner, busy reading the payment', 'US-3'),
    draw: (s) => {
      s.parts.push(`<rect x="${PX}" y="${PY}" width="${PW}" height="${TAB_TOP - PY}" fill="#1E1E1E"/>`)
      const cx = PX + PW / 2, cy = 330
      s.parts.push(`<g fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round">${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<path d="M${cx + a * 110} ${cy + b * 80} v${b * 30} h${-a * 30}"/>`).join('')}</g>`)
      s.parts.push(`<circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="#555555" stroke-width="5"/><path d="M${cx} ${cy - 22} a22 22 0 0 1 22 22" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`)
      s.text('Checking this payment…', cy + 150, { bold: true, color: '#FFFFFF', anchor: 'middle' })
      s.tabBar('qrCode')
    },
    omits: { title: 'the scanner has no header here.', primary: 'waiting: nothing to press.' },
    notes: ['B2 is "the scanner, busy" (§6.1) and has no words. Recommended: one line while it reads the request, the card and the group. Words PROPOSED.', 'QUESTION: a paste lands here too; same busy state?'],
  },
  notice('18-b2-cant-reach-community.svg', T('18', 'B2', 'the read cannot reach the community, or the phone is offline', 'US-25, US-11'), '',
    "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again.", ['Try again', 'Done'],
    ['§3.5 names a frame for a dead handle (K8a) but none for a read that fails on the way. Recommended: B3g\'s words here; "Try again" reads again, and a handle the first read spent then shows K8a.', 'QUESTION: is a failed read spent?']),
  notice('19-b2n-not-set-up-revised.svg', T('19', 'B2n (K8b revised)', 'not an approval device yet, with Done', 'US-7'), '',
    "This phone isn't an approval device at Riverside FC yet. Add it here, or approve on the phone you added.", ['Add this phone', 'Done'],
    ['K8b revised: "or approve on the phone you added", with Done (§6.2); the strip shows the old words and no Done. Only the drawing is PROPOSED. With upstream\'s change, "Add this phone" here is a second phone (01, 02).']),
  {
    file: '20-b3-approve-a-payment-revised.svg', title: T('20', 'B3 (K5a revised)', 'the warning first, the decimals and the time left', 'US-4, US-6, US-20'),
    draw: (s) => k5a(s),
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as the strip\'s K5a.' },
    notes: ['K5a revised: the warning first and in full, the full seller address, "2 min left" from the request\'s expiry (§6.1 B3). The strip has the warning last and "Code works until 14:05". Only the drawing is PROPOSED; the host would be bold (§3.5 step 7).'],
  },
  {
    file: '21-b3-your-group.svg', title: T('21', 'B3', 'the group cannot be read', 'US-4'),
    draw: (s) => k5a(s, { group: 'Your group' }),
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as K5a.' },
    notes: ['§3.5 step 5: "A group that cannot be read shows as "Your group"". The plan\'s words; never drawn. Rule 5 still asks the device to name the group (§4).', 'QUESTION: is "Your group" enough for rule 5?'],
  },
  notice('22-b3-card-unreadable.svg', T('22', 'B3', 'the card cannot be read', 'US-4'), '',
    "Tessero Keyring couldn't read this card at Riverside FC. Nothing was approved.", ['Done'],
    ['Rule 5: what the device shows MUST name the card, label and last four (§4). §3.5 reads them with payments/community/mine but says nothing when that fails or lacks the card. Recommended: refuse; nothing sent. Words PROPOSED.', 'QUESTION: refuse, or show the card with no label?']),
  {
    file: '23-b3-other-currencies.svg', title: T('23', 'B3', 'amounts in JPY and KWD', 'US-4, US-30'),
    draw: (s) => {
      s.header()
      let y = band(s, WARN, TOP - 10)
      for (const a of ['Up to 40.00 USD', 'Up to 4,000 JPY', 'Up to 12.500 KWD']) {
        y = s.text('Approve a payment', y, { size: 18, bold: true, color: MUTED }) + 2
        y = s.text(a, y, { size: 30, bold: true }) + 14
        s.alternatives(y); y += 16
      }
      s.text('up to forty US dollars · up to four thousand yen · up to twelve and a half Kuwaiti dinars', y, { size: 14, color: MUTED, lineHeight: 18 })
    },
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as K5a.', primary: 'only the amount line is drawn; Approve and Decline are as S20.' },
    notes: ['The decimals are the plan\'s (0, 2, 3, §4). Not stated: the thousands mark ("4,000"), the order of number and code, an asset code\'s decimals, and what a screen reader says for KWD. The grey line is the spoken form; all but the USD one PROPOSED.'],
  },
  {
    file: '24-b3-seller-did.svg', title: T('24', 'B3', 'a seller that is a DID', 'US-24'),
    draw: (s) => k5a(s, { seller: '<the seller\'s name>', sellerSub: 'sportshop.example' }),
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as K5a.' },
    notes: ['A seller DID shows a host-like label until step 7.6, then the seller\'s name (US-24), but the plan names no source for the name. Recommended: the name with the label under it, so the member can still check it. The layout is PROPOSED.', 'QUESTION: where does the name come from?'],
  },
  {
    file: '25-b3-largest-text.svg', title: T('25', 'B3', 'at the largest text size, the warning first', 'US-30'),
    draw: (s) => {
      s.header()
      let y = TOP - 10
      const lines = Math.ceil(textWidth(WARN, 22) / (CONTENT_W - 28)) + 0.4
      const h = Math.round(lines * 28 + 22)
      s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${ERROR}" fill-opacity="0.10" stroke="${ERROR}" stroke-width="1.5"/>`)
      s.text(WARN, y + 11, { size: 22, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 28, color: ERROR })
      y += h + 16
      y = s.text('Riverside FC asks', y, { size: 20, bold: true, color: MUTED }) + 4
      y = s.text('Approve a payment', y, { size: 28, bold: true }) + 4
      y = s.text('Up to 40.00 USD', y, { size: 38, bold: true }) + 14
      y = s.text('Seller', y, { size: 20, color: MUTED })
      y = s.text('sportshop.example/kit/ball-5', y + 4, { size: 22, bold: true }) + 8
      rule(s, y); y += 10
      factRow(s, 'Card', 'Club card · visa ···· 4242', y, 24)
      s.parts.push(`<rect x="${PX + PW - 7}" y="${HEADER_BOTTOM + 6}" width="4" height="150" rx="2" fill="${MUTED}"/>`)
    },
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as K5a.', primary: 'Approve and Decline are below the fold, after the five details.' },
    notes: ['US-30 asks for every K screen at the largest text size; none is drawn. Recommended: K5a scrolls; the warning stays first and on screen when it opens (the shared-card warning stays on every frame with a card); Approve and Decline come after the details. PROPOSED.', 'QUESTION: or pin the buttons?'],
  },
  {
    file: '26-b3f-approve-face-id.svg', title: T('26', 'B3f (K5b revised)', 'the Face ID prompt titled Approve with Face ID', 'US-3, US-32'),
    draw: (s) => k5a(s, { prompt: 'ios' }),
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as K5b.' },
    notes: ['K5b revised: the prompt titled "Approve with {{biometric}}" (§6.2) over the revised K5a. The strip\'s prompt says only "Face ID". Only the drawing is PROPOSED.'],
  },
  {
    file: '27-b3f-android-fingerprint.svg', title: T('27', 'B3f (Android)', "Android's prompt titled Approve with your fingerprint", 'US-31'),
    draw: (s) => k5a(s, { prompt: 'android' }),
    omits: { tabBar: NO_TABS, title: 'a back arrow only, as K5b.' },
    notes: ['No picture shows Android, though every Member story holds on it (§1.1). BiometricPrompt with Keyring\'s title; {{biometric}} is "your fingerprint". Only the drawing is PROPOSED.', 'QUESTION: "your phone\'s lock" when no biometric is named, though a PIN never approves?'],
  },
  notice('28-b3f-biometric-unavailable.svg', T('28', 'B3f', 'Face ID is not available right now', 'US-32, US-31'), '',
    "Face ID isn't available right now. Nothing was approved. Try again in a moment.", ['Try again', 'Done'],
    ['The key store\'s failures notUsable, unavailable and held (§2.2) map to no frame; only notAvailable (A0n), lost (A1l, B2l) and cancelled do. Recommended: this, e.g. after too many failed tries. Words PROPOSED.', 'QUESTION: what do notUsable and held mean to a member?']),
  result('29-b4-approved-revised.svg', T('29', 'B4 (K6 revised)', 'Approved, within 5 minutes', 'US-3'), K6, ['Done'],
    ['K6 revised: "within 5 minutes" (§6.1 B4); the strip lacks it. Only the drawing is PROPOSED.']),
  result('30-b4-may-have-gone.svg', T('30', 'B4', 'the answer may have arrived', 'US-3, US-21'), `${K6} If the website still shows the code, approve again.`, ['Done'],
    ['§3.6: a send that may have arrived (mayHaveGone) shows K6\'s words and this line. No frame id and no picture. The words are the plan\'s; the question mark is PROPOSED.', 'QUESTION: the code was spent; can it be approved again?'], 'query'),
  result('31-b4w-waiting-with-instruction.svg', T('31', 'B4w', 'waiting, with the instruction kept', 'US-22'), K6, ['Done'],
    ['The member must still press "I approved it — continue", but B4w alone drops that line. Recommended: K6\'s words with "Waiting for Riverside FC to pay…" under them, and Done. Combination PROPOSED.', 'QUESTION: paying on the same phone, does the phone keep asking while away?'], 'wait', 'Waiting for Riverside FC to pay…'),
  result('32-b4w-no-answer.svg', T('32', 'B4w', 'no answer after 5 minutes', 'US-22, US-36'), "Riverside FC hasn't said whether it paid. Check its website.", ['Done'],
    ['§3.6: an unknown state stays B4w "until the 5 minutes end, then B4", whose words ("within 5 minutes") have run out by then. Recommended: this. Words PROPOSED.'], 'query'),
  result('33-b4w-waiting-for-governor.svg', T('33', 'B4w', 'the payment waits for an administrator', 'US-22'), "Riverside FC's administrators need to approve this payment. You'll see the result on its website.", ['Done'],
    ['awaitingApproval and held map to B4w, which stops asking after 5 minutes; a governor may take longer (V4, "Waiting for a governor"). Recommended: say so and stop. Words PROPOSED.'], 'wait'),
  {
    file: '34-c2-last-device-warning.svg', title: T('34', 'C2 (K1c)', 'removing the only approval device', 'US-13, US-40'),
    draw: (s) => {
      s.header(AD)
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove this phone at Riverside FC?', y)
        yy = sh.text("It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", yy + 6, { size: 17, lineHeight: 23 }) + 10
        yy = sh.text("It's your only approval device there. A new one can be added 72 hours after it goes.", yy, { size: 16, bold: true, color: ERROR, lineHeight: 22 }) + 18
        yy = destructive(sh, 'Remove', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over K1a that covers the tab bar, as K1c\'s does.', primary: 'the main action is destructive, drawn in the error colour, as K1c\'s is.' },
    notes: ['Upstream\'s change (companion 2026-12-22, 03) starts a 72-hour wait once the last approver goes; C2\'s words don\'t say so. The red line is PROPOSED, for the last device only. The rest is the plan\'s.'],
  },
  {
    file: '35-c2-removing.svg', title: T('35', 'C2 (K1c)', 'Removing… on the button', 'US-13'),
    draw: (s) => {
      s.header(AD)
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove this phone at Riverside FC?', y)
        yy = sh.text("It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", yy + 6, { size: 17, lineHeight: 23 }) + 18
        yy = destructive(sh, 'Removing…', yy, true) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over K1a that covers the tab bar, as K1c\'s does.', primary: 'the destructive button, dimmed while it works.' },
    notes: ['Flow C\'s waiting state, "Removing…" on the button (§6.1), was never drawn. The words are the plan\'s.', 'QUESTION: is Cancel live while removing?'],
  },
  notice('36-c2-agent-didnt-answer.svg', T('36', 'C2', "removing when the agent doesn't answer", 'US-13'), AD,
    "Your agent didn't answer. Check your connection, then try again. Nothing was removed.", ['Try again', 'Done'],
    ['Removing needs the agent\'s session (§6.2), but Flow C lists only C2e (the community). Recommended: A3h\'s words with "Nothing was removed." (PROPOSED); the same for A3e and A3a\'s causes.']),
  {
    file: '37-f1-loading.svg', title: T('37', 'F1', 'reading the list', 'US-27'),
    draw: (s) => {
      s.header(AD)
      const y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 40
      spinner(s, CONTENT_X + CONTENT_W / 2, y + 22)
      s.text('Reading the list…', y + 62, { size: 14, color: MUTED, anchor: 'middle' })
      s.tabBar(ON_TABS)
    },
    omits: { primary: 'waiting: nothing to press.' },
    notes: ['F1 reads approvers/list through the agent; Flow F names no waiting state. Recommended: this. "Reading the list…" is PROPOSED.'],
  },
  notice('38-f1-cant-read.svg', T('38', 'F1', 'the list cannot be read', 'US-27'), AD,
    "Tessero Keyring couldn't reach Riverside FC. Try again.", ['Try again'],
    ['Flow F reuses "A3g\'s words when the list can\'t be read", but A3g says "Nothing was added." Recommended: drop that sentence here. PROPOSED.']),
  {
    file: '39-f1-rows.svg', title: T('39', 'F1', 'a browser wallet, a device with no label, this phone not one of them', 'US-27, US-13'),
    draw: (s) => {
      s.header(AD)
      let y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 14
      y = deviceRow(s, 'Tessero Keyring — Pixel 8', 'added 12 Dec · last used 19 Dec', y, true)
      y = deviceRow(s, 'Browser wallet', 'added 10 Dec · never used', y, true)
      y = deviceRow(s, 'Approval device', 'added 2 Dec · never used', y, true) + 8
      y = s.body("This phone doesn't approve here.", y) + 12
      s.primaryButton('Add this phone', y)
      s.tabBar(ON_TABS)
    },
    notes: ['A device\'s label is optional and the browser wallet names itself; lastUsedAt exists and the website shows "never used". F1\'s empty rule assumes this phone has a row. Row words and the fallback label PROPOSED.', 'QUESTION: what label does the browser wallet send?'],
  },
  {
    file: '40-g1-with-community.svg', title: T('40', 'G1', 'what I approved, naming the community', 'US-28'),
    draw: (s) => {
      s.header('What I approved')
      let y = s.text('Riverside FC', TOP, { bold: true })
      y = s.text('sportshop.example · up to 40.00 USD · 18 Dec 14:03', y + 4, { size: 16, color: MUTED, lineHeight: 22 }) + 10
      rule(s, y)
    },
    omits: { tabBar: 'G1\'s placement is not in §6.2 (not in this plan, wording assumed); not one of K1 to K4.', primary: 'a list; nothing to press.' },
    notes: ['Not in this plan (stretch, US-28): unscheduled. US-28\'s acceptance lists community, seller, ceiling and time; G1\'s row has no community, and it opens from one community\'s screen. Recommended: the community above each row, one list for all. PROPOSED.'],
  },
  {
    file: '41-g1-empty.svg', title: T('41', 'G1', 'nothing approved yet', 'US-28'),
    draw: (s) => {
      s.header('What I approved')
      s.body("You haven't approved any payments yet.", TOP)
    },
    omits: { tabBar: 'G1\'s placement is not in §6.2 (not in this plan, wording assumed); not one of K1 to K4.', primary: 'an empty list; nothing to press.' },
    notes: ['Not in this plan (stretch, US-28): unscheduled. G1\'s empty state (Appendix, Flow G), the plan\'s assumed words; never drawn.'],
  },
  {
    file: '42-d-payments-hub.svg', title: T('42', 'D', 'one Payments page for approval devices and own cards', 'US-15, US-16, US-35'),
    draw: (s) => {
      s.header('Payments')
      let y = testBand(s, HEADER_BOTTOM)
      y = boxRow(s, AD, 'Riverside FC', y + 4)
      y = boxRow(s, 'Your cards', 'Everyday card ending 4242 · Active', y)
      s.primaryButton('Add a card', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['My Agent → Payments opens Approval devices (US-35); once the own card is built (step 7.7), o1 makes Payments the own-card page. Recommended: one page with both. "Your cards" PROPOSED; the rest from the plan and strip o1. The test-mode band applies to own cards only.', 'QUESTION: one page or two rows?'],
  },
  {
    file: '43-d1-seller-not-verified.svg', title: T('43', 'D1', 'a seller whose identity is not verified', 'US-15'),
    draw: (s) => {
      s.header('Requests')
      let y = s.text('Research helper asks to pay', TOP, { bold: true })
      y = s.text('12.50 USD', y + 6, { size: 32, bold: true }) + 8
      y = s.text('To "Example Books"', y, { size: 17 }) + 8
      y = s.text("The seller's identity is NOT verified.", y, { size: 17, bold: true, color: ERROR }) + 8
      y = s.text('With Everyday card ending 4242', y, { size: 17 }) + 8
      y = s.text('Expires in 4 min', y, { size: 16, color: MUTED }) + 10
      s.text('Nothing is paid unless you approve. Approve only if you expected this payment.', y, { size: 17, lineHeight: 23 })
      const b = s.primaryButton('Approve', TABBED - 60)
      s.secondaryButton('Decline', b + 12)
      s.tabBar('myAgent')
    },
    notes: ['§3.7 builds "the NOT-verified line" (an open upstream question) but gives no words and no picture; o3 shows only the verified one. Its line is PROPOSED; the rest is o3\'s.', 'QUESTION: an icon as well, so it is not colour alone?'],
  },
  {
    file: '44-d1-cant-reach-agent.svg', title: T('44', 'D1', "the answer can't reach the agent", 'US-15'),
    draw: (s) => {
      s.header('Requests')
      s.errorNotice("Tessero Keyring couldn't reach your agent. Nothing was approved. Try again.", TOP - 8)
      s.primaryButton('Try again', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['Flow D\'s errors point at "companion part 3, P-6", which the companion does not hold (only o1 to o7). Recommended: B3e\'s words, reused. PROPOSED.'],
  },
  {
    file: '45-d-budgets-for-agents.svg', title: T('45', 'D', 'Budgets for agents, the list', 'US-16'),
    draw: (s) => {
      s.header('Budgets for agents')
      let y = testBand(s, HEADER_BOTTOM)
      y = deviceRow(s, 'Research helper', 'Up to 20.00 USD a payment · until 31 Dec 2026', y + 4, false)
      chevron(s, y - 40)
      s.primaryButton('Give a budget', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['o6 has a "Budgets for agents" row and one budget, but no list. Which agents may be given one is open (companion part 3). List and "Give a budget" PROPOSED; the values are o6\'s.'],
  },
  {
    file: '46-d-remove-card.svg', title: T('46', 'D', 'removing a card', 'US-16'),
    draw: (s) => {
      s.header('Everyday card')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove this card?', y)
        yy = sh.text("Your agent can't pay with Everyday card ending 4242 any more. Its budgets end too.", yy + 6, { size: 17, lineHeight: 23 }) + 18
        yy = destructive(sh, 'Remove', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over the card page (o6).', primary: 'the main action is destructive, as K1c\'s.' },
    notes: ['o6 has "Remove this card" and "Pause this card" beside "Freeze this card", none explained. Recommended: confirm first. Words PROPOSED.', 'QUESTION: what happens to waiting payments, and how is pause not freeze?'],
  },
  {
    file: '47-us39-waiting-row.svg', title: T('47', 'US-39 (before 01)', 'a new phone waits for this phone to approve it', 'US-39'),
    draw: (s) => {
      let y = community(s)
      y = boxRow(s, 'A new phone is waiting for your approval', 'Tessero Keyring — Pixel 8 · 14 min left', y, ERROR)
      deviceRow(s, 'This phone', 'added 18 Dec', y + 4, true)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    omits: { primary: 'the row opens 01; no main button.' },
    notes: ['01 has no way in: notices are read when the app opens (04), and nothing wakes the phone (an open upstream question). Recommended: this row on the community screen and Approval devices, opening 01. Words PROPOSED.', 'QUESTION: how does the member know to open it?'],
  },
  {
    file: '48-us39-declined.svg', title: T('48', 'US-39 (after 02)', 'the other phone said no', 'US-39'),
    draw: (s) => {
      s.header(AD)
      s.errorNotice('Your other phone said no. Nothing was added.', TOP - 8)
      s.primaryButton('Done', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['02 waits for the other phone, but nothing says what this phone shows if the other one declines. Words PROPOSED. The 15 minutes running out is S53.', 'QUESTION: can the new phone learn of a decline at all, or does its next tap just come back held (S52)?'],
  },
  {
    file: '49-us40-cooling-off-admins.svg', title: T('49', 'US-40 (03)', 'the 72-hour wait, telling the member who can stop the cards', 'US-40, US-41'),
    draw: (s) => {
      s.header(AD)
      const cx = CONTENT_X + CONTENT_W / 2
      s.parts.push(`<circle cx="${cx}" cy="${TOP + 40}" r="30" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx} ${TOP + 22} v18 l12 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
      let y = s.heading('You can add a phone again on Fri 25 Dec at 09:40', TOP + 90) + 8
      y = s.body('Every phone that approved your Riverside FC payments was removed on Tue 22 Dec at 09:40. To keep your cards safe, a new one can be added 72 hours later.', y) + 14
      s.text("Didn't remove them yourself? Tell Riverside FC's administrators now.", y, { size: 16, bold: true, color: ERROR, lineHeight: 22 })
      s.primaryButton('Done', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['03 and 04 say "Freeze your cards on Riverside FC\'s website", but the member\'s pages (V1 to V3) have no freeze; only the console does (V4). Recommended: send the member to the administrators. All words PROPOSED.', 'QUESTION: can a member stop a card at all?'],
  },
  notice('50-us41-didnt-add-it.svg', T('50', 'US-41 (after 04)', "I didn't add it", 'US-41'), AD,
    'Remove that phone on Riverside FC\'s website, under "Your approval devices". Then tell Riverside FC\'s administrators.', ['Done'],
    ['04\'s "I didn\'t add it" leads nowhere drawn. Removing another phone in the app is Flow F (step 7.6). Recommended: the website, as C0 does. Words PROPOSED except "Your approval devices".']),
  {
    file: '51-us43-requests-entry.svg', title: T('51', 'US-43 (before 06)', "your agent's payment waits under Requests", 'US-43'),
    draw: (s) => {
      s.header('Requests')
      let y = s.text('Requests for you', TOP, { size: 22, bold: true }) + 14
      y = boxRow(s, 'Riverside FC asks you to approve a payment your agent started', 'Up to 40.00 USD · sportshop.example · 2 min left', y)
      void y
      s.tabBar('myAgent')
    },
    omits: { primary: 'the row opens 06; no main button.' },
    notes: ['06 opens "from the agent\'s request, not from a scanned code", but §3.8 decided a step-up is approved only from a scan or a paste. Recommended: Requests, as Flow D\'s are. Words PROPOSED.', 'QUESTION: does the rule allow this channel?'],
  },
  // ------------------------------------------------ the upstream payments branch approver fixes (a4b80e1e8, ead2eaf7e, 9ad891f89; plugin f001531)
  notice('52-us39-still-not-approved.svg', TU('52', 'US-39 (after 02)', 'a tap that comes back held: still not approved', 'US-39'), AD,
    'Your other phone hasn\'t approved this phone yet. Approve it there, then tap "I approved it — continue" again.', ['I approved it — continue', 'Cancel'],
    ['Upstream payments branch: the resent finish comes back held while no live approver has said yes. The browser plugin allows at most five resends. Words PROPOSED.', 'QUESTION: stop after five taps, as the plugin does, and say what then?']),
  notice('53-us39-ran-out.svg', TU('53', 'US-39 (after 02)', 'the enrolment ran out after 15 minutes', 'US-39'), AD,
    "This phone's enrolment ran out before another device approved it. Nothing was added.", ['Start again', 'Done'],
    ['Upstream payments branch: the hold lasts 900 s. The portal (9ad891f89) calls this "an enrolment that ran out before another device approved it"; these words follow it. "Start again" runs Flow A from A3. Words PROPOSED.', 'QUESTION: delete the key, as A4e does?']),
  {
    file: '54-us41-phone-removed-notice.svg', title: TU('54', 'US-41 (04, removed)', "a notice: a phone was removed that you didn't remove", 'US-41, US-13'),
    draw: (s) => {
      s.header(AD)
      let y = band(s, "A change you didn't make?", TOP)
      y = s.text('A phone that approved your payments was removed', y, { size: 22, bold: true, lineHeight: 27 }) + 8
      y = factRow(s, 'At', 'Riverside FC', y)
      y = factRow(s, 'Device', 'Tessero Keyring — Pixel 8', y)
      y = factRow(s, 'When', 'Today 09:40', y)
      s.text("If you didn't remove it, someone else may control your account. Tell Riverside FC's administrators now.", y + 4, { size: 16, lineHeight: 21 })
      const b = s.primaryButton("I didn't remove it", BOTTOM - 120)
      const c = s.secondaryButton('Open approval devices', b + 12)
      s.tertiaryButton('I removed it', c + 8)
    },
    omits: { tabBar: 'a notice screen, drawn as 04 is; §6.2 does not place the notices.' },
    notes: ['Upstream payments branch: notices/0.1 kinds are enrolled, enrollmentHeld and removed; 04 draws only "added". Pull only; Keyring is the only reader for now (the browser plugin can\'t read unattended). Words PROPOSED, after 04.'],
  },
  {
    file: '55-us41-this-phone-removed.svg', title: TU('55', 'US-41', 'this phone was removed, and still reads its notices', 'US-41, US-13'),
    draw: (s) => {
      let y = community(s)
      y = s.errorNotice('This phone no longer approves your Riverside FC payments. It was removed on Tue 22 Dec at 09:40, because your keys changed.', y)
      y = s.text("Didn't do this? Tell Riverside FC's administrators.", y + 12, { size: 15, color: MUTED, lineHeight: 20 }) + 12
      s.primaryButton('Done', y)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: ['Upstream payments branch: a removed device can still read notices for 30 days, so it can say why; the reason comes from removedBy (here keysChanged). No "Add this phone" while the 72 hours run. Words PROPOSED.', 'QUESTION: the words for each removedBy value?'],
  },
  {
    file: '56-us42-key-change-warning.svg', title: TU('56', 'US-42 (05, revised)', 'before a key change: approval phones go, always cards stop for 72 hours', 'US-42'),
    draw: (s) => {
      s.header(undefined, { placeholder: '<key change>', assumed: "where Keyring changes the member DID's keys is the companion's open question." })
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
    notes: ['Upstream payments branch, fix C: any change to the keys in the member\'s DID document removes every approver (removedBy keysChanged) and starts the 72 hours (enrollmentCoolingOff, retryAfter). 05 lacks the red line for cards set to always. Words PROPOSED.'],
  },
  {
    file: '57-us40-cooling-off-keys-changed.svg', title: TU('57', 'US-40 (03, revised)', 'the 72-hour wait after a key change', 'US-40, US-42'),
    draw: (s) => {
      s.header(AD)
      let y = band(s, WARN, TOP - 10)
      y = s.text('You can add a phone again on Fri 25 Dec at 09:40', y, { size: 22, bold: true, lineHeight: 27 }) + 8
      y = s.text('Every phone that approved your Riverside FC payments was removed on Tue 22 Dec at 09:40, because your keys changed. A new one can be added 72 hours later.', y, { size: 16, lineHeight: 21 }) + 10
      y = factRow(s, 'Card', 'Club card · visa ···· 4242', y)
      s.text("Until then the Club card can't pay for Under-10 coaches: it asks your phone for every payment.", y, { size: 16, bold: true, color: ERROR, lineHeight: 21 })
      s.primaryButton('Done', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['Upstream payments branch: the time is enrollmentCoolingOff\'s retryAfter, as in 03. 03 gives no reason and no consequence; here removedBy keysChanged and a card set to always. A shared card is shown, so the warning comes first. Words PROPOSED.'],
  },
  {
    file: '58-us43-own-identity-payment.svg', title: TU('58', 'US-43 (06, revised)', 'a payment sent with your own identity', 'US-43'),
    draw: (s) => {
      s.header('Approve a payment')
      let y = band(s, WARN, TOP - 10)
      y = s.text("This payment was sent with your own identity, not from Riverside FC's website. Riverside FC asks you to approve it.", y - 2, { size: 16, bold: true, lineHeight: 21 }) + 8
      y = s.text('Up to 40.00 USD', y, { size: 30, bold: true }) + 10
      y = factRow(s, 'Seller', 'sportshop.example/kit/ball-5', y)
      y = factRow(s, 'Card', 'Club card · visa ···· 4242', y)
      y = factRow(s, 'Group', 'Under-10 coaches', y)
      s.text('2 min left', y, { size: 14, color: MUTED })
      const b = s.primaryButton('Approve', BOTTOM - 60)
      s.secondaryButton('Decline', b + 12)
    },
    omits: { tabBar: NO_TABS },
    notes: ['Upstream payments branch, fix D: with memberStepUp on, a pay signed with the member\'s own DID must name maxAmount and takes the member\'s step-up. The phone can\'t tell whether the member or their agent sent it, so 06\'s "Your agent started this payment" may be wrong. Words PROPOSED.', 'QUESTION: how does the hand-off reach the phone?'],
  },
  {
    file: '59-us43-max-amount-required.svg', title: TU('59', 'US-43', 'refused: maxAmountRequired', 'US-43'),
    draw: (s) => {
      s.header('Requests')
      let y = band(s, WARN, TOP - 10)
      y = s.errorNotice("Riverside FC needs the most you'll pay before it asks your phone. Nothing was paid. Ask again, naming the most you'll pay.", y)
      factRow(s, 'Card', 'Club card · visa ···· 4242', y + 12)
      s.primaryButton('Done', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['Upstream payments branch, fix D: the new refusal payments:maxAmountRequired goes to whoever sent the pay. The portal always names maxAmount and Keyring sends no pay (§1), so the phone sees it only if it shows the agent\'s result. Words PROPOSED.', 'QUESTION: show it in Keyring at all?'],
  },
  {
    file: '60-us43-when-the-phone-is-asked.svg', title: TU('60', 'US-43 (community screen)', 'a card and group line saying when the phone is asked', 'US-43, US-4'),
    draw: (s) => {
      let y = community(s)
      y = band(s, WARN, y)
      s.text('Club card · visa ···· 4242', y, { bold: true })
      y = s.text('Under-10 coaches · until Mar 1, 2027', y + 26, { size: 14, color: MUTED }) + 8
      y = s.text('Riverside FC asks this phone for payments over 25.00 USD.', y, { size: 16, lineHeight: 21 }) + 10
      rule(s, y)
      s.secondaryButton('Paste a payment link', y + 14)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    omits: { primary: 'a section of the community screen; its main button is S05\'s.' },
    notes: ['Upstream payments branch, fix D: memberStepUp (off, always, above an amount) is set on the card and on each group\'s opening; the stricter applies. "always" reads "for every payment". The console and portal show it (ead2eaf7e). The card list and "25.00 USD" are PROPOSED.', 'QUESTION: does payments/community/mine carry it?'],
  },
]

function drawA3(s: Screen, button: string): void {
  s.header(AD)
  let y = band(s, WARN, TOP - 10)
  y = s.text('Add this phone as an approval device at Riverside FC?', y, { size: 22, bold: true, lineHeight: 27 }) + 10
  y = s.text('An approval device is a phone you choose to say yes to your payments.', y, { size: 16, lineHeight: 21 }) + 8
  s.text("You'll approve payments you start on Riverside FC's website with this phone and Face ID. Nothing is ever paid from this phone.", y, { size: 16, lineHeight: 21 })
  const b = s.primaryButton(button, TABBED - 60)
  s.secondaryButton('Cancel', b + 12)
  s.tabBar('myAgent')
}

// ---------------------------------------------------------------- web frames (the community's website)
const WW = 1440, WH = 900, WACC = '#5B4FE0', WINK = '#1F2328', WMUTE = '#6B7280', WLINE = '#E5E7EB'
const wwrap = (s: string, max: number, size: number): string[] => {
  const out: string[] = []; let line = ''
  for (const w of s.split(' ')) { const n = line ? `${line} ${w}` : w; if (line && n.length * size * 0.53 > max) { out.push(line); line = w } else line = n }
  if (line) out.push(line); return out
}
class Web {
  parts: string[] = []
  text(s: string, x: number, y: number, o: { size?: number; bold?: boolean; color?: string; width?: number; mono?: boolean } = {}): number {
    const size = o.size ?? 15, lh = Math.round(size * 1.45), lines = wwrap(s, o.width ?? 1100, size)
    this.parts.push(`<text x="${x}" y="${y + size}" font-size="${size}"${o.bold ? ' font-weight="700"' : ''}${o.mono ? ' font-family="ui-monospace, Menlo, monospace"' : ''} fill="${o.color ?? WINK}">${lines.map((l, i) => `<tspan x="${x}" ${i ? `dy="${lh}"` : ''}>${esc(l)}</tspan>`).join('')}</text>`)
    return y + size + (lines.length - 1) * lh + 8
  }
  button(label: string, x: number, y: number, kind: 'fill' | 'line' = 'fill'): number {
    const w = label.length * 8.2 + 28
    this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="32" rx="6" fill="${kind === 'fill' ? WACC : '#FFFFFF'}" stroke="${WACC}"/>`,
      `<text x="${x + w / 2}" y="${y + 21}" font-size="14" font-weight="600" fill="${kind === 'fill' ? '#FFFFFF' : WACC}" text-anchor="middle">${esc(label)}</text>`)
    return x + w + 12
  }
  box(x: number, y: number, w: number, h: number, stroke = WLINE, fill = '#FFFFFF'): void { this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`) }
  note(lines: string, y = 760): void {
    this.box(900, y, 500, 110, '#C25E00', '#FFF8F1')
    this.text(lines, 916, y + 12, { size: 13, color: '#8A4A00', width: 470 })
  }
}
const page = (title: string, url: string, draw: (w: Web) => void): string => {
  const w = new Web()
  w.parts.push(`<rect width="${WW}" height="${WH}" fill="#FFFFFF"/>`, `<rect width="${WW}" height="44" fill="#F3F4F6"/>`,
    ...[0, 1, 2].map((i) => `<circle cx="${20 + i * 18}" cy="22" r="6" fill="${['#EF4444', '#F59E0B', '#10B981'][i]}"/>`),
    `<rect x="90" y="11" width="700" height="22" rx="11" fill="#FFFFFF" stroke="${WLINE}"/>`, `<text x="104" y="27" font-size="13" fill="${WMUTE}">${esc(url)}</text>`,
    `<line x1="0" y1="96" x2="${WW}" y2="96" stroke="${WLINE}"/>`, `<rect x="120" y="60" width="18" height="18" rx="4" fill="${WACC}"/>`,
    `<text x="146" y="75" font-size="16" font-weight="700" fill="${WINK}">Riverside FC</text>`, `<rect x="256" y="62" width="64" height="16" rx="8" fill="#EEF0FF"/><text x="288" y="74" font-size="10" font-weight="700" fill="${WACC}" text-anchor="middle">MEMBERS</text>`,
    `<text x="1230" y="75" font-size="13" fill="${WMUTE}" font-family="ui-monospace, Menlo, monospace">did:example:member</text>`)
  draw(w)
  return [`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${WH}" viewBox="0 0 ${WW} ${WH}" font-family="Inter, system-ui, sans-serif">`, `  <title>${esc(title)}</title>`,
    `  <desc>PROPOSED web frame for the agent-payments plan's story-by-story gaps: the community's member website (the VTC's admin-ui), drawn plainly in the style of strip c3. Not a Tessero screen.</desc>`, ...w.parts.map((p) => `  ${p}`), '</svg>', ''].join('\n')
}
const PORTAL_INTRO = 'The community holds these cards and pays for you, within your group\'s limits. Who answers for what is spent with a shared card is not settled, and a legal review is pending: spend only as your group agreed.'
const DEVICES_INTRO = 'A payment from this page waits for your approval on one of these. They are yours to manage: add one from your wallet app (Payments → Approval devices) or the browser plugin, signed as you; remove one here if you lose it. They approve only your own payments with community cards.'
const head = (w: Web): number => {
  let y = w.text('Portal › Payment cards', 120, 116, { size: 13, color: WMUTE })
  y = w.text('PAYMENT CARDS', 120, y, { size: 11, bold: true, color: WACC })
  y = w.text('Cards your groups may spend', 120, y - 4, { size: 28, bold: true })
  return w.text(PORTAL_INTRO, 120, y, { size: 14, color: WMUTE, width: 1150 }) + 10
}
const WEB: { file: string; svg: string }[] = [
  {
    file: '01-website-refusal-a0.svg',
    svg: page('PROPOSED · W01 A0: the website refuses a first payment (agent pay gap, US-35)', 'riverside.example/members/#/payments', (w) => {
      let y = head(w)
      y = w.text('• Club card · visa ···· 4242 · for Under-10 coaches · until Mar 1, 2027', 140, y, { size: 15 })
      w.box(140, y, 1100, 118, '#F5C2C7', '#FDF0F1')
      w.text('paying from this page needs your approval on a device of yours, and you have none enrolled at this community: enrol one from your wallet app (Payments → Approval devices), or pay from your own agent', 160, y + 16, { size: 16, color: '#4A0D15', width: 1060, bold: true })
      w.text('payment_tasks.rs@007dd875e:879-881, quoted in plan §6.1 A0 (the refusal strip c3 never draws)', 160, y + 84, { size: 12, color: WMUTE })
      y += 150
      y = w.text('Your approval devices', 120, y, { size: 18, bold: true })
      w.text(DEVICES_INTRO, 120, y, { size: 14, color: WMUTE, width: 1150 })
      w.note('PROPOSED drawing. The refusal\'s words are upstream\'s, verbatim from the plan; where and how the website shows them is not known (strip c3 has no refusal). QUESTION: does the website show this as a box, or in the pay form?')
    }),
  },
  {
    file: '02-device-label.svg',
    svg: page('PROPOSED · W02 A4: Your approval devices with the Tessero Keyring label (agent pay gap, US-2)', 'riverside.example/members/#/payments', (w) => {
      let y = head(w)
      y = w.text('Your approval devices', 120, y + 10, { size: 18, bold: true })
      y = w.text(DEVICES_INTRO, 120, y, { size: 14, color: WMUTE, width: 1150 }) + 6
      for (const [name, sub] of [['Tessero Keyring — iPhone 15', 'added Dec 18, 2026 · never used'], ['Tessero Keyring — Pixel 8', 'added Dec 12, 2026 · last used Dec 19, 2026']]) {
        w.text(`• ${name}`, 140, y, { size: 15, bold: true })
        w.text(sub, 400, y + 1, { size: 14, color: WMUTE })
        w.text('Remove', 740, y + 1, { size: 14, color: WACC, bold: true })
        y += 34
      }
      w.note('PROPOSED drawing. Strip c3 lists "Sam\'s phone", a device name, but plan §3.3 and §9 make the label "Tessero Keyring — {{model}}" and never the name the person set. "iPhone 15" is a PROPOSED example model. US-2 accepts on this list.')
    }),
  },
  {
    file: '03-copy-link.svg',
    svg: page('PROPOSED · W03 B0: a Copy link control beside Open it in your wallet (agent pay gap, US-14)', 'riverside.example/members/#/payments', (w) => {
      let y = head(w)
      y = w.text('• Club card · visa ···· 4242 · for Under-10 coaches · until Mar 1, 2027', 140, y, { size: 15 })
      y = w.text('Pay up to 40.00 USD at https://sportshop.example/cones with Club card (visa ···· 4242) for Under-10 coaches', 160, y + 6, { size: 15 })
      y = w.text('Scan this code with your wallet app. It shows you exactly what will be done; approve it there, then come back and continue.', 160, y, { size: 14, color: WMUTE })
      w.box(160, y + 6, 150, 150, WINK, '#FFFFFF')
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 3) % 4 < 2) w.parts.push(`<rect x="${170 + i * 22}" y="${y + 16 + j * 22}" width="18" height="18" fill="${WINK}"/>`)
      y += 172
      w.text('On the phone with your wallet? Open it in your wallet. The code works until 14:05.', 160, y, { size: 15 })
      w.parts.push(`<line x1="${160 + 'On the phone with your wallet? '.length * 7.05}" y1="${y + 19}" x2="${160 + 'On the phone with your wallet? Open it in your wallet'.length * 7.05}" y2="${y + 19}" stroke="${WACC}"/>`)
      w.box(156, y + 34, 132, 40, '#C25E00', '#FFF8F1')
      w.button('Copy link', 164, y + 38, 'line')
      const x = w.button('I approved it — continue', 160, y + 92)
      w.text('Cancel', x, y + 99, { size: 14, color: WMUTE })
      w.note('PROPOSED drawing of an open upstream question: a "Copy link" control (outlined) beside "Open it in your wallet", so a member paying on the phone need not press and hold the link (§3.8). Not ours to build; the other words are the website\'s, from strip c3 and plan B0.', 700)
    }),
  },
]

// ---------------------------------------------------------------- write
const WEB_OUT = path.join(OUT, '..', '..', 'web')
fs.mkdirSync(WEB_OUT, { recursive: true })
for (const dir of [OUT, WEB_OUT]) for (const f of fs.readdirSync(dir)) if (/^\d{2}-.*\.svg$/.test(f)) fs.unlinkSync(path.join(dir, f))
const names = new Set<string>()
for (const m of M) {
  if (!m.title.includes('PROPOSED')) throw new Error(`${m.file}: title lacks PROPOSED`)
  if (!m.notes?.length) throw new Error(`${m.file}: no notes`)
  if (names.has(m.file)) throw new Error(`duplicate ${m.file}`)
  names.add(m.file)
}
writeMockups(OUT, M)
for (const w of WEB) {
  if (!/^\d{2}-[a-z0-9-]+\.svg$/.test(w.file)) throw new Error(`bad name ${w.file}`)
  if (/<style|<script|foreignObject|href/.test(w.svg)) throw new Error(`${w.file}: outside the SVG 1.1 presentation subset`)
  fs.writeFileSync(path.join(WEB_OUT, w.file), w.svg)
}
console.log(`${M.length} Keyring frames → ${OUT}; ${WEB.length} web frames → ${WEB_OUT}`)
