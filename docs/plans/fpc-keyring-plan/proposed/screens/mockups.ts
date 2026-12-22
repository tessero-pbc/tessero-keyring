// PROPOSED mockups for fpc-keyring-plan.md: the frames of §6, which has no mockups yet (Flows A, B and C).
// Every screen here is a proposal for agreement, not a decision. Copy marked as the plan's is verbatim from it;
// every other word is PROPOSED. Drawn with scripts/plans/mockup-kit. Regenerate after any change here or to the tokens:
//   node --experimental-strip-types docs/plans/fpc-keyring-plan/proposed/screens/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/fpc-keyring-plan/proposed/screens
// Drawn with the Tessero brand pack (mockup kit tokens 3ff7e8dd78a1, the kit on docs/plans-agent-control-room). This
// branch's kit predates release/tessero's brand-neutral tokens and would draw another brand's colours, so these
// pictures sit outside a mockups/ folder and are not regenerated from this branch's kit. Once this branch takes
// release/tessero, rename the folder to mockups/ and regenerate with the commands below.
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

// ---------------------------------------------------------------- the rest of §6.1's frames and alternate states, story by story
const FILES = ['photos-2026.zip', 'team-roster.pdf', 'notes.md']
const webSpaceTop = (s: Screen, search = true): number => {
  s.header('Your web space')
  return search ? field(s, 'Search files', TOP - 8) : TOP
}
const fileRows = (s: Screen, names: string[], y: number): number => {
  for (const f of names) {
    s.text(f, y, { width: CONTENT_W - 150 })
    s.text('Replace · Delete', y + 2, { size: 14, bold: true, color: INK, x: RIGHT - 130, width: 130 })
    y += 34
    rule(s, y - 8)
  }
  return y
}
const spinner = (s: Screen, cx: number, cy: number): void => {
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="${SOFT}" stroke-width="3"/><path d="M${cx} ${cy - 11} a11 11 0 0 1 11 11" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
}
const PUSHED = { tabBar: 'pushed from My Agent, as the web space plan\'s screen is.' }
const FPC2: Mockup[] = [
  {
    file: '08-search-filtered.svg',
    title: 'PROPOSED · Contacts, filtered (FPC A2; copy from the plan)',
    draw: (s) => {
      s.header('Contacts')
      let y = field(s, 'Search contacts', TOP - 8, 'li')
      for (const n of ['Ana Lima', 'Eli Brown']) y = s.cardRow(n, y) + 10
      tabs(s)
    },
    omits: { primary: 'a list; no main action.' },
    notes: ['Only names containing the text, in the existing order; tapping one opens its details. The names are invented examples.'],
  },
  {
    file: '09-contacts-empty.svg',
    title: 'PROPOSED · Contacts with no contacts: no search field (FPC A1 empty; the app\'s existing words)',
    draw: (s) => {
      s.header('Contacts')
      const cx = CONTENT_X + CONTENT_W / 2
      s.parts.push(`<circle cx="${cx}" cy="${TOP + 70}" r="44" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="${cx}" cy="${TOP + 58}" r="12" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx - 22} ${TOP + 96} a22 18 0 0 1 44 0" fill="none" stroke="${INK}" stroke-width="3"/>`)
      let y = s.text('No contacts yet', TOP + 140, { bold: true, size: 22, anchor: 'middle' })
      y = s.text('Relationship credentials with people and organizations appear here.', y + 8, { size: 16, color: MUTED, anchor: 'middle', lineHeight: 22 })
      y = s.text('What are Contacts?', y + 14, { size: 16, bold: true, color: INK, anchor: 'middle' })
      s.primaryButton('Invite Contact', y + 24)
      tabs(s)
    },
    notes: ['US-3: unchanged. The words are the app\'s own (EmptyContactsList, the VRC module\'s en.json); the only change is that "Search contacts" is not shown.'],
  },
  {
    file: '10-notes-empty.svg',
    title: 'PROPOSED · Contact details: Notes with no note (FPC B1; copy from the plan)',
    draw: (s) => {
      s.header('Ana Lima')
      let y = s.placeholder(TOP, [200, 140]) + 18
      y = s.placeholder(y, [220]) + 24
      y = s.text('NOTES', y, { size: 14, bold: true, color: MUTED }) + 8
      s.tertiaryButton('Add a note', y)
      tabs(s)
    },
    omits: { primary: 'a section of an existing screen.' },
    notes: ['The grey bars stand for the existing sections of ContactDetails. "Add a note" opens the editor (04).'],
  },
  {
    file: '11-note-not-saved.svg',
    title: 'PROPOSED · Note editor, not saved (FPC B2e; copy from the plan)',
    draw: (s) => {
      s.header('Note about Ana Lima')
      const y0 = s.errorNotice('The note was not saved. Try again.', TOP - 8) + 12
      s.parts.push(`<rect x="${CONTENT_X}" y="${y0}" width="${CONTENT_W}" height="200" rx="10" fill="${tok('color.modalBackground')}" stroke="${MUTED}" stroke-width="1.2"/>`)
      s.text('Met at the Riverside FC fundraiser. Coaches Under-10s.', y0 + 14, { x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 24 })
      const y = s.primaryButton('Save', BOTTOM - 60)
      s.secondaryButton('Cancel', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['The editor stays open with the text kept; "Save" retries the store. The notice sitting above the field is PROPOSED.'],
  },
  {
    file: '12-web-space-empty.svg',
    title: 'PROPOSED · Your web space, empty (FPC C1 empty; copy from the plan)',
    draw: (s) => {
      let y = webSpaceTop(s, false)
      y = s.body('Your web space is empty.', y + 8) + 16
      s.primaryButton('Add a file', y)
      s.secondaryButton('Export', BOTTOM)
    },
    omits: PUSHED,
    notes: ['The plan says the empty screen shows "Your web space is empty." with "Add a file". Hiding "Search files" here, and keeping "Export", are PROPOSED: the plan does not say.'],
  },
  {
    file: '13-adding-a-file.svg',
    title: 'PROPOSED · Your web space, adding (FPC C2; copy from the plan)',
    draw: (s) => {
      let y = webSpaceTop(s)
      spinner(s, CONTENT_X + 12, y + 12)
      y = s.text('Adding team-photo.jpg…', y, { x: CONTENT_X + 34, width: CONTENT_W - 34, bold: true }) + 16
      y = s.text('Files', y, { bold: true }) + 10
      fileRows(s, FILES, y)
      s.secondaryButton('Export', BOTTOM)
    },
    omits: { ...PUSHED, primary: 'waiting: nothing to press.' },
    notes: ['Sends pws/files/put to the VTA, then re-reads pws/files/list. Showing the line above the list, with the list still there, is PROPOSED. The file name is an invented example.'],
  },
  {
    file: '14-host-did-not-accept.svg',
    title: 'PROPOSED · Your web space, error (FPC C2e; copy from the plan)',
    draw: (s) => {
      let y = webSpaceTop(s)
      y = s.errorNotice('Your host did not accept the change. Nothing was changed.', y) + 12
      y = s.secondaryButton('Try again', y) + 20
      y = s.text('Files', y, { bold: true }) + 10
      fileRows(s, FILES, y)
    },
    omits: { ...PUSHED, primary: '"Try again" is the only action.' },
    notes: ['After a refused add, replace or delete. "Try again" resends. The list stays as it was.'],
  },
  {
    file: '15-searching-files.svg',
    title: 'PROPOSED · Your web space, searching (FPC C4; copy from the plan)',
    draw: (s) => {
      s.header('Your web space')
      let y = field(s, 'Search files', TOP - 8, 'rost')
      y = s.text('Files', y, { bold: true }) + 10
      fileRows(s, ['team-roster.pdf'], y)
      s.secondaryButton('Export', BOTTOM)
    },
    omits: { ...PUSHED, primary: 'built on the web space plan\'s screen 06.' },
    notes: ['Filters the names pws/files/list returned, on the phone; nothing is sent.'],
  },
  {
    file: '16-no-files-match.svg',
    title: 'PROPOSED · Your web space, no match (FPC C4; copy from the plan)',
    draw: (s) => {
      s.header('Your web space')
      let y = field(s, 'Search files', TOP - 8, 'invoice')
      s.body('No files match', y + 8)
      s.secondaryButton('Export', BOTTOM)
    },
    omits: { ...PUSHED, primary: 'nothing to do but change the search.' },
    notes: ['The plan gives no "Clear" here, unlike Contacts\' A1n (a gap, not drawn).'],
  },
]

// ---------------------------------------------------------------- gaps: states and decisions the plan does not draw or answer.
// Each is a PROPOSED answer; the question it answers is in its note and in the companion.
const gapTitle = (frame: string): string => `PROPOSED for a gap · ${frame} (the plan has no frame or words for this; every word here is proposed unless marked)`
const FPCG: Mockup[] = [
  {
    file: '17-gap-host-not-answering.svg',
    title: gapTitle('US-8, C2e when the host does not answer (words from the web space plan §6.5)'),
    draw: (s) => {
      let y = webSpaceTop(s)
      y = s.errorNotice('Your web space host is not answering.', y, 'No one can open your files until it is back. Your VTA still decides who may.') + 12
      y = s.secondaryButton('Try again', y) + 20
      y = s.text('Files', y, { bold: true }) + 10
      fileRows(s, FILES, y)
    },
    omits: { ...PUSHED, primary: '"Try again" is the only action.' },
    notes: ['Question: C2e has one message for a refused and an unanswered change. Proposed: "did not accept" when the host refuses, and the web space plan\'s §6.5 words (used here verbatim) when it does not answer, both saying nothing was changed.'],
  },
  {
    file: '18-gap-replace-confirm.svg',
    title: gapTitle('US-6, Replace a file'),
    draw: (s) => {
      s.header('Your web space')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Replace team-roster.pdf?', y)
        yy = sh.body('Anyone you let open it will open the new file instead.', yy + 6) + 20
        yy = sh.primaryButton('Choose a file', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over Your web space.' },
    notes: ['Question: "Replace" has no frame. §3.5 says grantees read the new bytes. Proposed: a sheet that says so before the picker opens; "Cancel" sends nothing.'],
  },
  {
    file: '19-gap-replacing.svg',
    title: gapTitle('US-6, replacing'),
    draw: (s) => {
      let y = webSpaceTop(s)
      spinner(s, CONTENT_X + 12, y + 12)
      y = s.text('Replacing team-roster.pdf…', y, { x: CONTENT_X + 34, width: CONTENT_W - 34, bold: true }) + 16
      y = s.text('Files', y, { bold: true }) + 10
      fileRows(s, FILES, y)
      s.secondaryButton('Export', BOTTOM)
    },
    omits: { ...PUSHED, primary: 'waiting: nothing to press.' },
    notes: ['C2 has words only for adding ("Adding <file name>…"). Proposed: the same line for a replace. Errors go to C2e.'],
  },
  {
    file: '20-gap-name-already-there.svg',
    title: gapTitle('US-6, adding a file whose name is already there'),
    draw: (s) => {
      s.header('Your web space')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('team-roster.pdf is already here', y)
        yy = sh.body('Replace it? Anyone you let open it will open the new file instead.', yy + 6) + 20
        yy = sh.primaryButton('Replace it', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over Your web space.' },
    notes: ['Question: "Add a file" and "Replace" both send pws/files/put, so adding a file with a name already there would quietly replace it. Proposed: ask first. Renaming ("Keep both") is left out because the plan defines no names.'],
  },
  {
    file: '21-gap-web-space-deleted.svg',
    title: gapTitle('US-7, after "Delete your web space"'),
    draw: (s) => {
      s.header('Your web space')
      const cx = CONTENT_X + CONTENT_W / 2
      s.parts.push(`<circle cx="${cx}" cy="${TOP + 40}" r="24" fill="none" stroke="${INK}" stroke-width="3"/><path d="M${cx - 10} ${TOP + 40} l7 7 l13 -14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`)
      s.text('Your web space was deleted. Every grant to it has ended.', TOP + 84, { bold: true, anchor: 'middle', lineHeight: 26 })
      s.primaryButton('Done', BOTTOM)
    },
    omits: PUSHED,
    notes: ['Question: the plan says C5 leads to "C1 empty", but §3.5 also removes the pointer, so there may be no web space to show. Proposed: a done screen, then back to My Agent. Whether the "Your web space" row stays there is for the web space plan.'],
  },
  {
    file: '22-gap-note-length.svg',
    title: gapTitle('US-4, the 2,000-character limit on a note'),
    draw: (s) => {
      s.header('Note about Ana Lima')
      s.parts.push(`<rect x="${CONTENT_X}" y="${TOP}" width="${CONTENT_W}" height="220" rx="10" fill="${tok('color.modalBackground')}" stroke="${MUTED}" stroke-width="1.2"/>`)
      s.text('Met at the Riverside FC fundraiser. Coaches Under-10s. Lives near the north pitch; ask about the kit order…', TOP + 14, { x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 24 })
      s.text('2,000 of 2,000', TOP + 228, { size: 14, color: MUTED, x: RIGHT - textWidth('2,000 of 2,000', 14) - 2, width: 140 })
      const y = s.primaryButton('Save', BOTTOM - 60)
      s.secondaryButton('Cancel', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['§3.4 sets 2,000 characters; §6.1 shows no limit. Proposed: a count under the field, shown near the limit, and the field takes no more text.'],
  },
  {
    file: '23-gap-delete-a-note.svg',
    title: gapTitle('US-4, deleting a note'),
    draw: (s) => {
      s.header('Note about Ana Lima')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Delete this note?', y)
        yy = sh.body('It is only on this phone, so it cannot be brought back.', yy + 6) + 20
        yy = destructive(sh, 'Delete note', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over the note editor.', primary: 'the main action is destructive, drawn in the error colour.' },
    notes: ['Question: the plan has "Add a note" and "Edit" but no way to delete a note. Proposed: "Delete note" in the editor, opening this sheet. Saving an empty note could do the same.'],
  },
  {
    file: '24-gap-no-files-match-clear.svg',
    title: gapTitle('US-6, C4 with no match, with "Clear"'),
    draw: (s) => {
      s.header('Your web space')
      const y = field(s, 'Search files', TOP - 8, 'invoice')
      const yy = s.body('No files match', y + 8)
      s.tertiaryButton('Clear', yy + 8)
      s.secondaryButton('Export', BOTTOM)
    },
    omits: { ...PUSHED, primary: '"Clear" is the main action here.' },
    notes: ['Question: Contacts\' A1n has "Clear"; C4 does not. Proposed: the same "Clear", which empties the field and shows every file.'],
  },
]

writeMockups(path.dirname(fileURLToPath(import.meta.url)), [...FPC, ...FPC2, ...FPCG])
