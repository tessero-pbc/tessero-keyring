// PROPOSED mockups for fpc-keyring-plan.md: the frames of §6, which has no mockups yet (Flows A, B and C).
// Every screen here is a proposal for agreement, not a decision. Copy marked as the plan's is verbatim from it;
// every other word is PROPOSED. Drawn with scripts/plans/mockup-kit. Regenerate after any change here or to the tokens:
//   node --experimental-strip-types docs/plans/fpc-keyring-plan/proposed/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/fpc-keyring-plan/proposed/mockups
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

// ---------------------------------------------------------------- fpc-keyring-plan §6, which has no mockups yet
const tabs = (s: Screen): void => s.tabBar('contacts')
const FPC: Mockup[] = [
  {
    file: '01-search-contacts.svg',
    title: 'PROPOSED · Contacts with search (FPC A1, "no mockups yet"; copy from the plan)',
    draw: (s) => {
      s.header('Contacts')
      let y = field(s, 'Search contacts', TOP - 8)
      for (const n of ['Ana Lima', 'Ben Okafor', 'Chloé Martin', 'Dev Rao', 'Eli Brown']) y = s.cardRow(n, y) + 10
      tabs(s)
    },
    omits: { primary: 'a list; no main action.' },
    notes: ['The field sits above the existing list. Each keystroke filters by name, ignoring case and accents. With no contacts, the field is hidden.'],
  },
  {
    file: '02-search-no-match.svg',
    title: 'PROPOSED · Contacts, no match (FPC A1n; copy from the plan)',
    draw: (s) => {
      s.header('Contacts')
      let y = field(s, 'Search contacts', TOP - 8, 'zoë')
      y = s.body('No contacts match', y + 30)
      s.tertiaryButton('Clear', y + 8)
      tabs(s)
    },
    omits: { primary: '"Clear" is the only action.' },
    notes: ['"Clear" empties the field and shows the full list again.'],
  },
  {
    file: '03-contact-notes.svg',
    title: 'PROPOSED · Contact details: the Notes section (FPC B1/B3; copy from the plan)',
    draw: (s) => {
      s.header('Ana Lima')
      let y = s.placeholder(TOP, [200, 140]) + 18
      y = s.placeholder(y, [220]) + 24
      y = s.text('NOTES', y, { size: 14, bold: true, color: MUTED }) + 8
      y = s.body('Met at the Riverside FC fundraiser. Coaches Under-10s.', y) + 6
      y = s.label('Only you can see this note.', y) + 10
      s.tertiaryButton('Edit', y)
      tabs(s)
    },
    omits: { primary: 'a section of an existing screen.' },
    notes: ['The grey bars stand for the existing sections of ContactDetails. With no note, the section shows "Add a note" instead. The note text is an invented example.'],
  },
  {
    file: '04-note-editor.svg',
    title: 'PROPOSED · Note editor (FPC B2; copy from the plan)',
    draw: (s) => {
      s.header('Note about Ana Lima')
      s.parts.push(`<rect x="${CONTENT_X}" y="${TOP}" width="${CONTENT_W}" height="220" rx="10" fill="${tok('color.modalBackground')}" stroke="${MUTED}" stroke-width="1.2"/>`)
      s.text('Met at the Riverside FC fundraiser. Coaches Under-10s.', TOP + 14, { x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 24 })
      const y = s.primaryButton('Save', BOTTOM - 60)
      s.secondaryButton('Cancel', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['Stored on the phone only. On an error it shows "The note was not saved. Try again." and keeps the text.'],
  },
  {
    file: '05-web-space-files.svg',
    title: 'PROPOSED · Your web space with file actions (FPC C1, P2; copy from the plan)',
    draw: (s) => {
      s.header('Your web space')
      let y = field(s, 'Search files', TOP - 8)
      y = s.text('Files', y, { bold: true })
      const bw = textWidth('Add a file', 16, true) + 22
      s.parts.push(`<rect x="${RIGHT - bw}" y="${y - 30}" width="${bw}" height="36" rx="8" fill="${INK}"/><text x="${RIGHT - bw / 2}" y="${y - 7}" font-size="16" font-weight="700" fill="${tok('button.primary.text')}" text-anchor="middle">Add a file</text>`)
      y += 10
      for (const f of ['photos-2026.zip', 'team-roster.pdf', 'notes.md']) {
        s.text(f, y, { width: CONTENT_W - 150 })
        s.text('Replace · Delete', y + 2, { size: 14, bold: true, color: INK, x: RIGHT - 130, width: 130 })
        y += 34
        rule(s, y - 8)
      }
      s.secondaryButton('Export', BOTTOM)
    },
    omits: { tabBar: 'pushed from My Agent, as the web space plan\'s screen is.', primary: 'built on the web space plan\'s screen 06.' },
    notes: ['Adds three things to web space screen 06: "Search files" above Files, "Add a file" beside Export, and "Replace" and "Delete" on each row. Where "Add a file" sits is PROPOSED.'],
  },
  {
    file: '06-delete-file.svg',
    title: 'PROPOSED · Delete a file (FPC C3; copy from the plan)',
    draw: (s) => {
      s.header('Your web space')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Delete team-roster.pdf?', y)
        yy = sh.body('Anyone you let open it can no longer open it.', yy + 6) + 20
        yy = destructive(sh, 'Delete', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over Your web space.', primary: 'the main action is destructive, drawn in the error colour.' },
    notes: ['Sends pws/files/delete, and the VTA revokes the file\'s grants. On an error: "Your host did not accept the change. Nothing was changed." with "Try again".'],
  },
  {
    file: '07-delete-web-space.svg',
    title: 'PROPOSED · Delete your web space (FPC C5; copy from the plan)',
    draw: (s) => {
      s.header('Your web space')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Delete your web space?', y)
        yy = sh.body('Every file and every grant to it ends. Export it first if you want a copy.', yy + 6) + 20
        yy = sh.primaryButton('Export first', yy) + 10
        yy = destructive(sh, 'Delete', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over Your web space.' },
    notes: ['Sends pws/space/delete. Making "Export first" the main button is PROPOSED.'],
  },
]


writeMockups(path.dirname(fileURLToPath(import.meta.url)), FPC)
