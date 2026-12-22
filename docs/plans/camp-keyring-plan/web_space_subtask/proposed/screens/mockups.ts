// PROPOSED mockups for web_space_subtask.md, story by story: every frame its stories need that no picture in
// ../../mockups (or the agent access subtask's mockups) shows yet. Every screen here is a proposal for agreement, not
// a decision. Every visible word is the plan's own (§6.1 to §6.8) unless a frame's notes list it as PROPOSED.
// NN-<slug>.svg here: Tessero Keyring frames, drawn with scripts/plans/mockup-kit. ../web/NN-<slug>.svg: a plain
// web frame, 1440x900, SVG 1.1 presentation subset.
// Regenerate after any change here or to the tokens (from the repository root):
//   node --experimental-strip-types docs/plans/camp-keyring-plan/web_space_subtask/proposed/screens/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/camp-keyring-plan/web_space_subtask/proposed/screens
// Drawn with the Tessero brand pack (mockup kit tokens 3ff7e8dd78a1): scripts/plans/mockup-kit/kit.ts and
// brands/tessero/mockup-tokens.mjs as they are on docs/plans-agent-control-room. This branch does not have them yet,
// and its kit draws the framework's purple buttons, so these proposals stay outside mockups/ folders: take those two
// files from that branch to regenerate with the commands above, and do not commit them here.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { HEADER_BOTTOM, TAB_TOP, CONTENT_X, CONTENT_W, esc, type Mockup, writeMockups } from '../../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../../scripts/plans/mockup-kit/tokens.ts'

const OUT = path.dirname(fileURLToPath(import.meta.url))
const WEB_OUT = path.join(OUT, '..', 'web')
const TOP = HEADER_BOTTOM + 24
const BOTTOM = TAB_TOP - 64
const TAB_NOTE = 'In the My Agent tab (MyAgentStack.tsx), like the plan\'s other web space screens (§6).'
const STEP_ACTIVITY = '7.8.'
const STEP_EXPORT = '7.7: not built yet.'
const NOT_IN_PLAN = 'Not in this plan: step 7.6, unscheduled (web_space_subtask, Appendix).'
const NO_LIST_ACTION = 'a list with no main action; a row opens its details (§6.3).'

type S = Parameters<Mockup['draw']>[0]

const t = (frame: string, what: string, words: 'plan' | 'proposed' = 'plan'): string =>
  `PROPOSED drawing · ${frame} ${what} (web space §6.1; ${words === 'plan' ? "the plan's words" : 'some words PROPOSED'})`

/** The existing spinner, drawn as a ring with a coloured arc centred on (cx, cy). */
const spinner = (s: S, cx: number, cy: number, r = 10, color = tok('color.primary') as string, track = tok('color.lightGrey') as string, trackOpacity = 1): void => {
  s.parts.push(
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${track}" stroke-opacity="${trackOpacity}" stroke-width="3"/>`,
    `<path d="M${cx} ${cy - r} a${r} ${r} 0 0 1 ${r} ${r}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`,
  )
}

const approveRows = (s: S, y: number): number => {
  y = s.layerRow('Who is asking', y, { muted: '<grantee>' })
  y = s.layerRow('What for', y, { muted: '<purpose>' })
  y = s.layerRow('What it can open', y, { muted: '<folder>' })
  y = s.layerRow('What it can do', y, { muted: 'Read' })
  return s.layerRow('For how long', y, { muted: 'For <n> hours' })
}

const contextSection = (s: S, y: number): number => {
  y = s.label('Your context', y)
  return s.layerRow('<client>', y, { muted: 'Reads <categories> until <time>' })
}

const whoHeader = (s: S): void => {
  s.header('Who can read it')
  s.tabBar('myAgent')
}

const details = (s: S, o: { sub?: boolean; activity?: boolean; act?: string } = {}): number => {
  s.header(undefined, { placeholder: '<grantee>' })
  s.tabBar('myAgent')
  let y = s.layerRow('What it can open', TOP, { muted: '<folder>' })
  y = s.layerRow('What it can do', y, { muted: o.act ?? 'Read and change' })
  y = s.layerRow('Until', y, { muted: '<time>' })
  if (o.sub !== false) y = s.layerRow('Passed on to', y, { muted: '<sub-agent>' })
  if (o.activity) y = s.layerRow('Activity', y)
  return y
}

const importForm = (s: S, y: number): number => {
  y = s.body('Your VTA copies an export into an empty space at the host you name. Grants are not copied.', y)
  y = s.layerRow('Export address', y + 8, { muted: '<export URL>' })
  return s.layerRow('Host address', y, { muted: '<host URL>' })
}

const picker = (s: S): number => {
  s.header('Choose a group room')
  s.tabBar('myAgent')
  const y = s.layerRow('<room>', TOP)
  return s.layerRow('<room>', y)
}

export const KEYRING: Mockup[] = [
  {
    file: '01-entry-my-agent-rows.svg',
    title: t('Entry', 'My Agent tab rows (§3.4 step 1, §6.3, §6.6, §6.8)', 'proposed'),
    draw: (s) => {
      s.header(undefined, { placeholder: '<My Agent>', assumed: 'the existing My Agent tab title; this plan gives none.' })
      s.tabBar('myAgent')
      let y = s.layerRow('<pending web space request>', TOP)
      y = s.placeholder(y + 12, [CONTENT_W * 0.6, CONTENT_W * 0.4]) + 8
      y = s.layerRow('Who can read it', y)
      y = s.layerRow('Your web space', y)
      s.layerRow('Activity', y)
    },
    omits: { primary: 'a menu of rows with no main action.' },
    notes: [TAB_NOTE, 'GAP (no screen): a pending web space request is "listed in the My Agent tab like a pending HCP request" (Flow A entry); neither plan draws that listing, so its row is a stand-in.', 'The three rows are the plan\'s entries (§6.3, §6.6, §6.8). Their order and the grey bars (existing rows) are PROPOSED.'],
  },
  {
    file: '02-a1w-sending.svg',
    title: t('A1w', 'Approve a request: sending'),
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = approveRows(s, TOP)
      const z = s.body('Sending your answer to your VTA…', y + 8)
      spinner(s, CONTENT_X + CONTENT_W - 12, z - 14)
    },
    omits: { primary: '"Approve" and "Decline" are disabled while the answer is on its way; the kit has no disabled button, so they are left out.' },
    notes: [TAB_NOTE, 'Frame A1w: the delegated-access sending state (its mockup 02) with A1\'s web space rows. Waits up to 30 seconds, then A2, A1e, A1r or A1o.'],
  },
  {
    file: '03-a1k-checking.svg',
    title: t('A1k', 'Approve a request: checking'),
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = approveRows(s, TOP)
      s.errorNotice("We couldn't confirm your answer.", y + 8, 'Check "Who can read it" before trying again.')
      s.primaryButton('Checking…', BOTTOM)
      spinner(s, CONTENT_X + 40, BOTTOM + 26, 9, '#FFFFFF', '#FFFFFF', 0.35)
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame A1k: "Check again" reads "Checking…" and is disabled (drawn enabled: the kit has no disabled style). Nothing is sent before the VTA\'s answer to pws/requests/get; then A1, A2, A1d, A1o, A1x, A1r, or A1e again.'],
  },
  {
    file: '04-a2-approved.svg',
    title: t('A2', 'Approve a request: approved, read or read and change'),
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.heading('Approved.', TOP)
      y = s.body('<grantee> can open <folder> until <time>.', y + 8)
      y = s.alternatives(y + 16)
      y = s.heading('Approved.', y + 16)
      s.body('<grantee> can open <folder> and change it until <time>.', y + 8)
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame A2: two alternatives on one screen, split by the dashed rule: a read grant above, a grant whose act has write below (§6.2).', 'Shown only once the VTA confirms. "Done" goes to Who can read it (B1).'],
  },
  {
    file: '05-b0-loading.svg',
    title: t('B0', 'Who can read it: loading'),
    draw: (s) => {
      whoHeader(s)
      spinner(s, CONTENT_X + CONTENT_W / 2, TOP + 60, 14)
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'Frame B0: the existing spinner, on opening the screen, on returning to it and on pull to refresh (§3.4 step 4). Both adapters\' lists and pws/host/status are read.'],
  },
  {
    file: '06-b0e-vta-not-reached.svg',
    title: t('B0e', 'Who can read it: the VTA not reached'),
    draw: (s) => {
      whoHeader(s)
      s.errorNotice('Your VTA could not be reached. Nothing is shown until it answers.', TOP)
      s.primaryButton('Try again', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame B0e, the delegated-access frame D0e: no row is shown from a stale copy. "Try again" lists again (B0).', '"Try again" in the primary tier follows mockup 05.'],
  },
  {
    file: '07-b1z-no-web-space.svg',
    title: t('B1z', 'Who can read it: no web space yet'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      s.body('You have no web space yet.', y + 4)
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'Frame B1z: pws/host/status answers none. The line replaces the web space section\'s rows and empty line; no host error is shown (§6.3).'],
  },
  {
    file: '08-b1-two-grantees.svg',
    title: t('B1', 'Who can read it: two grantees on one folder', 'proposed'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.layerRow('<grantee>', y, { muted: 'Opens <folder> until <time>' })
      s.layerRow('<second grantee>', y, { muted: 'Opens <folder> until <time>' })
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'Frame B1 for US-13: two grantees on the same folder are two rows, one each (§6.3).', 'PROPOSED: the stand-in "<second grantee>", only to tell the rows apart.'],
  },
  {
    file: '09-b1-after-revoking-one.svg',
    title: t('B1', 'Who can read it: one of two grantees revoked', 'proposed'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      s.layerRow('<second grantee>', y, { muted: 'Opens <folder> until <time>' })
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'After revoking <grantee> (D3), the other\'s row stays (US-13). The same list shows on the other linked phone after a refresh when the grant was revoked there (US-28, D0s).', 'PROPOSED: the stand-in "<second grantee>".'],
  },
  {
    file: '10-b1u-unknown-type-gap.svg',
    title: t('B1u', 'Who can read it: a grant of an unknown type (gap)', 'proposed'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.layerRow('<grantee>', y, { muted: 'Opens <folder> until <time>' })
      s.body('One grant is not shown. Update Tessero Keyring to see it.', y + 12, tok('color.mediumGrey') as string)
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'GAP (open decision): the plan skips an unknown grant type silently, so the list can look complete when it is not.', 'PROPOSED, the recommended answer: the line "One grant is not shown. Update Tessero Keyring to see it." Question: say a grant is hidden, or skip it silently?'],
  },
  {
    file: '11-b1-write-row-gap.svg',
    title: t('B1', 'Who can read it: a read-and-change grant (gap)', 'proposed'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.layerRow('<grantee>', y, { muted: 'Opens <folder> until <time>' })
      s.layerRow('<grantee>', y, { muted: 'Opens and changes <folder> until <time>' })
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'GAP (open decision): §6.3 gives one row line, "Opens <folder> until <time>", for read and for read-and-change grants; the context section tells a write grant apart.', 'PROPOSED, second row: "Opens and changes <folder> until <time>". Question: show what a grantee can do in the list?'],
  },
  {
    file: '12-c3-details-no-sub-agent.svg',
    title: t('C3/D1', "A web space grant's details: read, no sub-agent, with Activity"),
    draw: (s) => {
      details(s, { sub: false, activity: true, act: 'Read' })
      s.primaryButton('Revoke', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, '"Passed on to" is absent when there is no sub-agent (C3). The "Activity" row opens Activity filtered to this grant (§6.4).', '"Revoke" is the critical button style in the app; the kit draws it as primary.'],
  },
  {
    file: '13-d1-revoke-sheet-gap.svg',
    title: t('D1', 'Revoke sheet for a web space grant (gap)', 'proposed'),
    draw: (s) => {
      details(s)
      s.bottomSheet((q, y) => {
        y = q.heading('Revoke "<grantee>"?', y)
        y = q.body('Its next request will be refused. Work it already started is not guaranteed to stop.', y + 8)
        return q.primaryButton('Revoke', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'GAP (contradiction): D1 opens the delegated-access revoke sheet, whose body says "We\'ll tell it to stop using what it already read, and show you when it has heard." A web space grant has no revocation notice (§1.5), so that line is untrue here.', 'PROPOSED: the heading with <grantee>, and a body reusing D3\'s two lines. Question: which words does the web space sheet carry?'],
  },
  {
    file: '14-d2w-revoking.svg',
    title: t('D2w', 'Revoke sheet: revoking'),
    draw: (s) => {
      details(s)
      s.bottomSheet((q, y) => {
        const z = q.body('Revoking…', y)
        spinner(q, CONTENT_X + CONTENT_W - 12, z - 14)
        return z + 40
      })
    },
    omits: { primary: '"Revoke" is disabled while revoking; the kit has no disabled button, so it is left out.' },
    notes: [TAB_NOTE, 'Frame D2w: sends pws/capabilities/revoke once and stays "Revoking…" until the re-list shows no capability in the revoked lineage (§3.4 step 4). The row in Who can read it reads "Revoking…" too (next drawing).'],
  },
  {
    file: '15-d2e-row-revoking.svg',
    title: t('D2e', 'Who can read it: a row revoking'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.layerRow('<grantee>', y, { muted: 'Revoking…' })
      s.layerRow('<second grantee>', y, { muted: 'Opens <folder> until <time>' })
    },
    omits: { primary: NO_LIST_ACTION },
    notes: [TAB_NOTE, 'Frames D2w and D2e: the row state "Revoking…" stays while offline; the revoke is retried at app start, on opening the list and on "Try again" (§3.4 step 4). The restart retry is US-10.', 'PROPOSED: the stand-in "<second grantee>".'],
  },
  {
    file: '16-d2e-not-reached-gap.svg',
    title: t('D2e', 'Revoke sheet: the VTA not reached (gap)', 'proposed'),
    draw: (s) => {
      details(s)
      s.bottomSheet((q, y) => {
        y = q.errorNotice('We couldn\'t reach your VTA, so "<grantee>" is still connected.', y)
        return q.primaryButton('Try again', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'GAP (missing error state): web space D2e names only the row\'s "Revoking…" and a "Try again" no frame shows. The delegated-access sheet says "We couldn\'t reach your VTA, so "<client>" is still connected."', 'PROPOSED: that line with <grantee>, and "Try again" on the sheet. Question: which words, given a folder grant is not "connected"?'],
  },
  {
    file: '17-d3-revoked.svg',
    title: t('D3', 'Revoke: done, without the told line'),
    draw: (s) => {
      details(s)
      s.bottomSheet((q, y) => {
        y = q.body('Revoked. Its next request will be refused.', y)
        y = q.body('Work it already started is not guaranteed to stop.', y + 8)
        return q.primaryButton('Done', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame D3: the delegated-access outcome (its mockup 09) without the told / not-told line, because a web space capability has no revocation notice (§6.1, Flow D).', 'Shown only once the re-list confirms the sweep.'],
  },
  {
    file: '18-d3m-revoked-within-a-minute.svg',
    title: t('D3m', 'Revoke: done, host without the per-request check'),
    draw: (s) => {
      details(s)
      s.bottomSheet((q, y) => {
        y = q.body('Revoked. Its next request will be refused within a minute.', y)
        y = q.body('Work it already started is not guaranteed to stop.', y + 8)
        return q.primaryButton('Done', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame D3m (US-19): §3.6\'s fallback, a host with no per-request check; the host-reported check mode picks this first line.'],
  },
  {
    file: '19-d4-incomplete.svg',
    title: t('D4', 'Revoke incomplete: a sub-agent remains'),
    draw: (s) => {
      details(s)
      s.bottomSheet((q, y) => {
        y = q.heading('Revoke incomplete', y)
        y = q.body('These still have access:', y + 8)
        y = q.layerRow('<sub-agent>, through <grantee>', y + 4)
        y = q.body('Work it already started is not guaranteed to stop.', y + 8)
        y = q.primaryButton('Try again', y + 16)
        return q.secondaryButton('Close', y + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame D4 (US-15): one row per remaining grantee, here a sub-agent named as in the list. "Close" is the delegated-access outcome\'s (its §6.5); web space D4 lists only "Try again".'],
  },
  {
    file: '20-e1w-retrying.svg',
    title: t('E1w', 'Who can read it: host not answering, re-reading'),
    draw: (s) => {
      whoHeader(s)
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.errorNotice('Your web space host is not answering.', y + 4, 'No one can open your files until it is back. Your VTA still decides who may.')
      s.layerRow('<grantee>', y + 8, { muted: 'Opens <folder> until <time>' })
      s.primaryButton('Try again', BOTTOM)
      spinner(s, CONTENT_X + 40, BOTTOM + 26, 9, '#FFFFFF', '#FFFFFF', 0.35)
    },
    omits: {},
    notes: [TAB_NOTE, 'Frame E1w: the existing spinner on "Try again" while pws/host/status is read again; then B1, or E1 if still down.'],
  },
  {
    file: '21-f1n-empty-space.svg',
    title: t('F1n', 'Your web space: empty'),
    draw: (s) => {
      s.header('Your web space')
      s.tabBar('myAgent')
      let y = s.layerRow('Host', TOP, { muted: '<host URL>' })
      y = s.label('Files', y + 12)
      y = s.body('Your web space is empty.', y + 4)
      s.tertiaryButton('Import', y + 16)
    },
    omits: { primary: 'as screen 6: rarely used actions, drawn as tertiary buttons.' },
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F1n (US-23). Whether "Export" still shows on an empty space is not said; it is left out here (gap).'],
  },
  {
    file: '22-f1-file-row-copy.svg',
    title: t('F1', 'Not in this plan: Your web space: a file row with "Copy to a group room"'),
    draw: (s) => {
      s.header('Your web space')
      s.tabBar('myAgent')
      let y = s.layerRow('Host', TOP, { muted: '<host URL>' })
      y = s.label('Files', y + 12)
      y = s.layerRow('<folder>/', y)
      y = s.layerRow('<file>', y)
      y = s.tertiaryButton('Copy to a group room', y - 4)
      y = s.tertiaryButton('Export', y + 16)
      s.tertiaryButton('Import', y + 8)
    },
    omits: { primary: 'as screen 6: rarely used actions, drawn as tertiary buttons.' },
    notes: [TAB_NOTE, NOT_IN_PLAN, 'The entry of Flow G (US-24): a file row offers "Copy to a group room" (§6.6, §6.7); hidden when the rooms write phase has not shipped. Drawn as a row action under the file, as the delegated-access mockup 28 draws "Revoke".'],
  },
  {
    file: '23-f1-folder-opened-gap.svg',
    title: t('F1', 'Your web space: a folder opened (gap)', 'proposed'),
    draw: (s) => {
      s.header(undefined, { placeholder: '<folder>', assumed: 'a folder opening to its names has no title in §6.6.' })
      s.tabBar('myAgent')
      const y = s.layerRow('<file>', TOP)
      s.layerRow('<file>', y)
    },
    omits: { primary: 'a list of names with no main action.' },
    notes: [TAB_NOTE, STEP_EXPORT, 'GAP (no screen): §6.6 says "a folder opening to its names" but no frame shows it. PROPOSED: the folder name as the title and its names as rows, as screen 6\'s Files.'],
  },
  {
    file: '24-f2w-exporting.svg',
    title: t('F2w', 'Export your web space: working'),
    draw: (s) => {
      s.header('Export your web space')
      s.tabBar('myAgent')
      const y = s.body('Your VTA asks your host for a copy of every file. You get a link that works once, for one hour.', TOP)
      const z = s.body('Your VTA is making your export…', y + 24)
      spinner(s, CONTENT_X + CONTENT_W - 12, z - 14)
    },
    omits: { primary: 'while the VTA works, the action is replaced by the line and the existing spinner (mockup 07\'s note).' },
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F2w: then F3, or F2e.'],
  },
  {
    file: '25-f3c-link-copied.svg',
    title: t('F3c', 'Export your web space: link copied', 'proposed'),
    draw: (s) => {
      s.header('Export your web space')
      s.tabBar('myAgent')
      const y = s.heading('Your export is ready.', TOP)
      s.body('Link copied. It works once, for one hour.', y + 12)
      const b = s.primaryButton('Open link', BOTTOM - 56)
      s.secondaryButton('Copy link', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F3c (US-29): the link is on the clipboard, marked sensitive where the OS allows; nothing is fetched, so the link stays unused.', 'PROPOSED: the line\'s place under the heading; the plan does not say where it shows.'],
  },
  {
    file: '26-f5-importing.svg',
    title: t('F5', 'Import a web space: importing'),
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      importForm(s, TOP)
      s.primaryButton('Importing…', BOTTOM)
      spinner(s, CONTENT_X + 40, BOTTOM + 26, 9, '#FFFFFF', '#FFFFFF', 0.35)
    },
    omits: {},
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F5 working: "Import" reads "Importing…" (drawn enabled: the kit has no disabled style). Then F6, F5u, F5x or F5e.'],
  },
  {
    file: '27-f6-imported.svg',
    title: t('F6', 'Import a web space: done'),
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      s.heading('Your files are in the new space. Your old space and its grants are unchanged.', TOP)
    },
    omits: { primary: 'F6 gives no action; the person goes back (gap: no "Done").' },
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F6 (US-21): no grant moved, the old space is not changed or retired, and the #pws pointer still names the old host (§3.7). Mockup 10\'s note quotes only the first sentence.'],
  },
  {
    file: '28-f5e-not-empty.svg',
    title: t('F5e', 'Import a web space: the space is not empty'),
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      const y = s.errorNotice('That space is not empty. Choose an empty one.', TOP)
      importForm(s, y + 16)
      s.primaryButton('Import', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F5e: nothing written; the person changes the host address, or goes back.', 'PROPOSED: the error above the form.'],
  },
  {
    file: '29-f5e-host-refused.svg',
    title: t('F5e', 'Import a web space: the new host refused'),
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      const y = s.errorNotice('The new host refused the import. Nothing was changed.', TOP)
      importForm(s, y + 16)
      s.primaryButton('Import', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F5e: nothing written.', 'PROPOSED: the error above the form.'],
  },
  {
    file: '30-f5e-not-checked.svg',
    title: t('F5e', 'Import a web space: the export could not be checked'),
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      const y = s.errorNotice('The export could not be checked. Nothing was changed.', TOP)
      importForm(s, y + 16)
      s.primaryButton('Import', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, STEP_EXPORT, 'Frame F5e (US-21): the signature or the digest does not match; never offered as unsigned (F5u).', 'PROPOSED: the error above the form.'],
  },
  {
    file: '31-g2-copying.svg',
    title: t('G2', 'Not in this plan: Copy to a group room: copying'),
    draw: (s) => {
      picker(s)
      s.bottomSheet((q, y) => {
        y = q.body('A copy goes to <room>. Members of the group can read it. The file stays in your web space.', y)
        y = q.primaryButton('Copying…', y + 16)
        spinner(q, CONTENT_X + 40, y - 26, 9, '#FFFFFF', '#FFFFFF', 0.35)
        return q.secondaryButton('Cancel', y + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, NOT_IN_PLAN, 'Frame G2 working: "Copy to room" reads "Copying…" while the VTA reads the file and writes it to the room\'s VTC (drawn enabled: the kit has no disabled style).'],
  },
  {
    file: '32-h1-activity-loading.svg',
    title: t('H1', 'Activity: loading'),
    draw: (s) => {
      s.header('Activity')
      s.tabBar('myAgent')
      spinner(s, CONTENT_X + CONTENT_W / 2, TOP + 60, 14)
    },
    omits: { primary: 'a read-only timeline with no action.' },
    notes: [TAB_NOTE, STEP_ACTIVITY, 'Frame H1: the existing spinner while the pws adapter reads the VTA audit log beside the context events.'],
  },
  {
    file: '33-h1e-activity-not-loaded.svg',
    title: t('H1e', 'Activity: not loaded'),
    draw: (s) => {
      s.header('Activity')
      s.tabBar('myAgent')
      s.errorNotice('Activity could not be loaded.', TOP)
      s.primaryButton('Try again', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, STEP_ACTIVITY, 'Frame H1e (US-18), the delegated-access frame E1e: "Try again" reads again (H1).'],
  },
]

// ---- web frames: plain, neutral greys, one accent, 1440x900, SVG 1.1 presentation subset ----

const ACCENT = '#3B5BDB'
const webFrame = (title: string, desc: string, url: string, body: string[]): string => {
  const lines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900" font-family="Helvetica, Arial, sans-serif">`,
    `  <title>${esc(title)}</title>`,
    `  <desc>${esc(desc)}</desc>`,
    `  <rect width="1440" height="900" fill="#FFFFFF"/>`,
    `  <rect x="0" y="0" width="1440" height="64" fill="#EDEDED"/>`,
    `  <circle cx="28" cy="32" r="7" fill="#C8C8C8"/><circle cx="50" cy="32" r="7" fill="#C8C8C8"/><circle cx="72" cy="32" r="7" fill="#C8C8C8"/>`,
    `  <rect x="110" y="16" width="1200" height="32" rx="16" fill="#FFFFFF" stroke="#D0D0D0"/>`,
    `  <text x="130" y="38" font-size="16" fill="#606060">${esc(url)}</text>`,
    `  <rect x="420" y="250" width="600" height="${120 + body.length * 34}" rx="12" fill="#F7F7F7" stroke="#DDDDDD"/>`,
    `  <rect x="420" y="250" width="8" height="${120 + body.length * 34}" fill="${ACCENT}"/>`,
    ...body.map((b, i) => `  <text x="470" y="${320 + i * 34}" font-size="${i === 0 ? 28 : 20}"${i === 0 ? ' font-weight="700"' : ''} fill="${i === 0 ? '#202020' : '#505050'}">${esc(b)}</text>`),
    `  <text x="40" y="870" font-size="14" fill="#909090">${esc(desc)}</text>`,
    `</svg>`,
    '',
  ]
  return lines.join('\n')
}

const WEB: { file: string; svg: string }[] = [
  {
    file: '01-export-link-expired.svg',
    svg: webFrame(
      "PROPOSED drawing · F3x the browser, export link used or older than an hour (web space §6.1; the plan's words)",
      'PROPOSED drawing, web frame F3x (US-20): the VTA answers a used or hour-old export link. The page text is the plan\'s; its layout and the link stand-in are PROPOSED. Served by the VTA, never the host (§3.7).',
      '<export link>',
      ['This link has expired.'],
    ),
  },
]

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(WEB_OUT, { recursive: true })
  for (const dir of [OUT, WEB_OUT]) for (const f of fs.readdirSync(dir)) if (/^\d{2}-.*\.svg$/.test(f)) fs.unlinkSync(path.join(dir, f))
  writeMockups(OUT, KEYRING)
  for (const w of WEB) {
    if (/<style|<script|foreignObject|href/.test(w.svg)) throw new Error(`${w.file}: outside the SVG 1.1 presentation subset`)
    fs.writeFileSync(path.join(WEB_OUT, w.file), w.svg)
  }
  console.log(`${KEYRING.length} Tessero Keyring frames → ${OUT}; ${WEB.length} web frame → ${WEB_OUT}`)
}
