// Keyring frames for agent-control-room-plan.md drawn by UI-UX in its first round (F0 Connect, F0c Confirm connect, F0x
// Can't verify, J1 Pause, J2 Resume) and taken in with Alberto's decisions of 2026-12-22 (2026-12-22-al.md). Only those
// five are used; mockups.ts writes them as 13 to 17 (EARLIER_NAMES). Drawn with scripts/plans/mockup-kit; nothing here
// writes a file.
import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, type Mockup, type Screen, textWidth } from '../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../scripts/plans/mockup-kit/tokens.ts'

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
    `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 30}" font-size="18" font-weight="600" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`,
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
  s.text(word, y + 2, { size: 14, bold: true, color: MUTED, x: RIGHT - 24 - ww, width: ww + 4 })
  chevron(s, y + 22)
  let yy = s.text(step, y + 26, { size: 16, width: CONTENT_W - 30 })
  yy = s.text(where, yy + 2, { size: 14, color: MUTED, width: CONTENT_W - 30 })
  rule(s, yy + 10)
  return yy + 22
}

/** §6.3's Agent screen: "<step id> <step title>", its word, "Doing: <phase in words>", where, last push. */
const page = (s: Screen, a: { step: string; word: string; doing?: string; where: string; push: string }, y = TOP): number => {
  y = s.heading(a.step, y)
  y = s.text(a.word, y + 6, { bold: true, color: MUTED }) + 14
  if (a.doing) y = fact(s, 'Doing', a.doing, y)
  y = fact(s, 'Where', a.where, y)
  return fact(s, 'Last push', a.push, y)
}
/** §6.0's Keyring agents list, word for word. */
const AG3 = { step: '7.6 Room port', word: 'Waiting for you', where: "Ana's machine 1", push: '12 min ago' }

// ---------------------------------------------------------------- the Keyring frames §6.1 marks "to draw" or "to redraw"
export const CR: Mockup[] = [
  {
    file: '01-connect.svg',
    title: 'Connect (control room F0, §6.3; copy from the plan)',
    draw: (s) => {
      s.header('Control room')
      let y = s.body('Scan the code your team\'s control room shows.', TOP + 10) + 12
      y = s.label('The board shows it under More → Connect Keyring, or run crctl keyring code.', y) + 20
      y = s.primaryButton('Scan code', BOTTOM - 60)
      s.secondaryButton('Paste code', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['Reached from My Agent → AI agents → "Control room" while the Developer switch is on and no service is connected. Reads the service DID from the code, then fetches its DID document over HTTPS.', 'Copy from the plan (§6.3, Connect); the layout is this drawing\'s, the plan\'s F0 screen (§6.0).'],
  },
  {
    file: '02-confirm-connect.svg',
    title: 'Confirm connect (control room F0c, §6.3; copy from the plan)',
    draw: (s) => {
      s.header('Control room')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Connect to control.example.org?', y)
        yy = sh.body('You\'ll see your team\'s agents and what each is doing.', yy + 6) + 20
        yy = sh.primaryButton('Connect', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE },
    notes: ['"Connect" asks for the app\'s step-up (Face ID or passcode). The VTA then signs the authenticate document naming the service (recipient, domain).', '"Cancel" is the sheet\'s secondary action (§6.3, Confirm connect).'],
  },
  {
    file: '03-cant-verify.svg',
    title: 'Can\'t verify (control room F0x, §6.3; copy from the plan)',
    draw: (s) => {
      s.header('Control room')
      const y = s.errorNotice('Keyring can\'t verify this control room.', TOP, 'Check the code on the board\'s More page, or ask a maintainer.')
      s.primaryButton('Scan again', BOTTOM)
      void y
    },
    omits: { tabBar: ABOVE },
    notes: ['Nothing is stored. Either the DID document could not be fetched over HTTPS, it did not match the DID, or it lists no endpoint.', 'The Tessero pack swaps "Keyring" for the brand name in the app strings. The plan\'s word is kept here.'],
  },


  {
    file: '06-pause-one.svg',
    title: 'Pause one agent (control room J1, §6.3; copy from the plan)',
    draw: (s) => {
      s.header('agent-5')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Pause agent-5?', y)
        yy = sh.body('It finishes its current change, pushes it and waits.', yy + 6) + 20
        yy = sh.primaryButton('Pause', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE },
    notes: ['No step-up. The sheet shows "Received", then the agent shows "Pausing after its current change", then "Paused".'],
  },
  {
    file: '07-resume.svg',
    title: 'Resume (control room J2, §6.3; copy from the plan)',
    draw: (s) => {
      s.header('agent-9')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Resume agent-9?', y)
        yy = sh.body("Resuming only cancels a pause that is still in progress; an agent that has already paused does not restart. An agent started by hand can't be paused or resumed from here.", yy + 6) + 20
        yy = sh.primaryButton('Resume', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE },
    notes: ['The app\'s step-up, then a signed resume.'],
  },


]


/** The five used, generator name → file in this folder. */
export const EARLIER_NAMES: [string, string][] = [
  ['01-connect.svg', '13-connect.svg'],
  ['02-confirm-connect.svg', '14-confirm-connect.svg'],
  ['03-cant-verify.svg', '15-cant-verify.svg'],
  ['06-pause-one.svg', '16-pause-one.svg'],
  ['07-resume.svg', '17-resume.svg'],
]
