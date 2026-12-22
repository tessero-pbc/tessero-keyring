// PROPOSED mockups for agent-control-room-plan.md: the Keyring frames §6.1 marks "to draw" or "to redraw" (F0, F0c, F0x, F1, F2, J1, J2, J3, J4).
// Every screen here is a proposal for agreement, not a decision. Copy marked as the plan's is verbatim from it;
// every other word is PROPOSED. Drawn with scripts/plans/mockup-kit. Regenerate after any change here or to the tokens:
//   node --experimental-strip-types docs/plans/agent-control-room-plan/proposed/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/agent-control-room-plan/proposed/mockups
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

// ---------------------------------------------------------------- the Keyring frames §6.1 marks "to draw" or "to redraw"
const CR: Mockup[] = [
  {
    file: '01-connect.svg',
    title: 'PROPOSED · Connect (control room F0, "to draw"; copy from the plan)',
    draw: (s) => {
      s.header('Control room')
      let y = s.body('Scan the code your team\'s control room shows.', TOP + 10) + 12
      y = s.label('The board shows it under More → Connect Keyring, or run crctl keyring code.', y) + 20
      y = s.primaryButton('Scan code', BOTTOM - 60)
      s.secondaryButton('Paste code', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['Reached from My Agent → AI agents → "Control room" while the Developer switch is on and no service is connected. Reads the service DID from the code, then fetches its DID document over HTTPS.', 'Layout PROPOSED; copy from the plan.'],
  },
  {
    file: '02-confirm-connect.svg',
    title: 'PROPOSED · Confirm connect (control room F0c, "to draw"; copy from the plan)',
    draw: (s) => {
      s.header('Control room')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Connect to <origin>?', y)
        yy = sh.body('You\'ll see your team\'s agents and what each is doing.', yy + 6) + 20
        yy = sh.primaryButton('Connect', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE },
    notes: ['"Connect" asks for the app\'s step-up (Face ID or passcode). The VTA then signs the authenticate document naming the service (recipient, domain).', 'The plan has no "Cancel" here. It is PROPOSED, as every sheet has a way out.'],
  },
  {
    file: '03-cant-verify.svg',
    title: 'PROPOSED · Can\'t verify (control room F0x, "to draw"; copy from the plan)',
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
    file: '04-agents-list.svg',
    title: 'PROPOSED · Control room as the agents list (F1, "to redraw"; copy from the plan)',
    draw: (s) => {
      s.header('Control room')
      let y = agentRow(s, 'agent-3', '7.6 Keep the old endpoint', "Ana's machine 1 · last push 25 min ago", 'Waiting for you', TOP)
      y = agentRow(s, 'agent-5', '7.8 Apply review fixes', "Ana's machine 1 · last push 4 min ago", 'Working', y)
      y = agentRow(s, 'agent-9', '7.18 People room', "Ana's machine 2 · last push 40 min ago", 'Paused', y)
      agentRow(s, 'agent-7', '7.12 Deadlines view', "Ben's machine 1 · last push 2 min ago", 'Working', y)
    },
    omits: { tabBar: ABOVE, primary: 'a list; each row opens the agent\'s page.' },
    notes: ['Each row shows the name, "<step id> <step title>", "<developer>\'s <machine label> · last push <age> ago" and one word. Read every 15 s while open.', 'Step titles are invented examples, and so is the red colour for "Waiting for you" (PROPOSED).'],
  },
  {
    file: '05-agent-page.svg',
    title: 'PROPOSED · The agent\'s page, no buttons at 7.22 (F2, "to redraw"; copy from the plan)',
    draw: (s) => {
      s.header('agent-5')
      let y = s.heading('7.8 Apply review fixes', TOP)
      y = s.text('Working', y + 6, { bold: true, color: MUTED }) + 14
      y = fact(s, 'Doing', 'Applying fixes', y)
      y = fact(s, 'Where', "Ana's machine 1", y)
      fact(s, 'Last push', '4 min ago', y)
    },
    omits: { tabBar: ABOVE, primary: 'no buttons on this page at 7.22 (F2).' },
    notes: ['F2 says "Doing: <phase in words>". The label-and-value layout is PROPOSED. Step 7.23 adds Pause, Resume and Revoke (06 to 08).'],
  },
  {
    file: '06-pause-one.svg',
    title: 'PROPOSED · Pause one agent (J1, "to redraw as the one-agent sheet"; copy from the plan)',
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
    title: 'PROPOSED · Resume (J2, "to draw"; copy from the plan)',
    draw: (s) => {
      s.header('agent-9')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Resume agent-9?', y)
        yy = sh.body('It carries on from where it paused.', yy + 6) + 20
        yy = sh.primaryButton('Resume', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE },
    notes: ['The app\'s step-up, then a signed resume.'],
  },
  {
    file: '08-revoke.svg',
    title: 'PROPOSED · Revoke (J3, "to draw"; copy from the plan)',
    draw: (s) => {
      s.header('agent-9')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Revoke agent-9?', y)
        yy = sh.body('It stops now and cannot start again. Its step is freed.', yy + 6) + 20
        yy = destructive(sh, 'Revoke', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE, primary: 'the main action is destructive, drawn in the error colour.' },
    notes: ['Shown to maintainers only. The app\'s step-up, then a signed revoke-agent; the step shows "Free". The kit has no destructive button, so this one is drawn in the error colour (PROPOSED).'],
  },
  {
    file: '09-question-card.svg',
    title: 'PROPOSED · Needs you, as the question card (J4, "to redraw"; copy from the plan)',
    draw: (s) => {
      s.header('agent-3')
      let y = s.text('agent-3 asks:', TOP, { bold: true })
      y = s.body('Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?', y + 6) + 12
      y = fact(s, 'Its recommendation', 'keep it for now and remove it once clients have moved', y)
      y = s.primaryButton('Accept assumption', BOTTOM - 120)
      y = s.secondaryButton('Not now', y + 12)
      s.tertiaryButton('Open on the board', y + 8)
    },
    omits: { tabBar: ABOVE },
    notes: ['"Accept assumption" asks for the app\'s step-up, then sends a signed accept-assumption, and the screen reads "Accepted. agent-3 carries on."', 'The recommendation is the plan\'s example data (§6.0).'],
  },
]


writeMockups(path.dirname(fileURLToPath(import.meta.url)), CR)
