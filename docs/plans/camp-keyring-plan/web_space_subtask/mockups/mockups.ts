// The mockups for web_space_subtask.md, drawn with scripts/plans/mockup-kit. Every visible string is copied
// from the plan's section 6 copy (6.2 to 6.7); text in angle brackets is the plan's own field marker, shown as the
// plan writes it. The files are numbered in the order of the flow walkthroughs (section 6.1). Regenerate after any
// change here, to section 6's copy, or to the theme tokens:
//   node --experimental-strip-types docs/plans/camp-keyring-plan/web_space_subtask/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/camp-keyring-plan/web_space_subtask/mockups
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { HEADER_BOTTOM, TAB_TOP, type Mockup, writeMockups } from '../../../../../scripts/plans/mockup-kit/kit.ts'

const PLAN = 'web_space_subtask'
const TOP = HEADER_BOTTOM + 24
const BOTTOM = TAB_TOP - 64
const TAB_NOTE = 'In the My Agent tab (MyAgentStack.tsx); the tab reads "AI agents" when agent connect is on (§6).'
const NO_PRIMARY = 'a list with no main action; a row opens its details, whose action is "Revoke" (§6.3).'
const P2_NOTE = 'A P2 screen; not built yet (§7.7).'
const P3_NOTE = 'A P3 (stretch) screen: valuable, not requested; not built yet (§7.6).'

type S = Parameters<Mockup['draw']>[0]

const contextSection = (s: S, y: number): number => {
  y = s.label('Your context', y)
  return s.layerRow('<client>', y, { muted: 'Reads <categories> until <time>' })
}

const copyPicker = (s: S): number => {
  s.header('Choose a group room')
  s.tabBar('myAgent')
  const y = s.layerRow('<room>', TOP)
  return s.layerRow('<room>', y)
}

export const MOCKUPS: Mockup[] = [
  {
    file: '01-approve-folder-grant.svg',
    title: `Approve a request: web space (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<grantee>' })
      y = s.layerRow('What for', y, { muted: '<purpose>' })
      y = s.layerRow('What it can open', y, { muted: '<folder>' })
      y = s.layerRow('What it can do', y, { muted: 'Read' })
      y = s.layerRow('For how long', y, { muted: 'For <n> hours' })
      s.body('Your VTA gives this access and can end it. Your web space host checks with your VTA every time.', y + 8)
      const b = s.primaryButton('Approve', BOTTOM - 56)
      s.secondaryButton('Decline', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, 'The approve screen of agent_access_subtask, with web space rows. "What it can do" is "Read" or "Read and change"; "For how long" is "For <n> hours" or "For <n> days".', 'Approve asks for the phone lock first.', '"What for" is the purpose text of the request; the VTA records it with the approval (§3.4).'],
  },
  {
    file: '02-who-can-read-it.svg',
    title: `Who can read it: both grant types (${PLAN} §6.3)`,
    draw: (s) => {
      s.header('Who can read it')
      s.tabBar('myAgent')
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.layerRow('<grantee>', y, { muted: 'Opens <folder> until <time>' })
      y = s.layerRow('<sub-agent>, through <grantee>', y, { muted: 'Opens <folder> until <time>' })
      s.layerRow('<grantee>', y, { muted: 'Revoke incomplete' })
    },
    omits: { primary: NO_PRIMARY },
    notes: [TAB_NOTE, 'The sub-agent row is indented under its parent in the app; the kit draws it flush (§6.3).', 'The last row shows a row state in place of its line; the other state is "Revoking…".', 'Section labels in the muted label style are a mockup choice.'],
  },
  {
    file: '03-who-can-read-it-empty.svg',
    title: `Who can read it: empty (${PLAN} §6.3)`,
    draw: (s) => {
      s.header('Who can read it')
      s.tabBar('myAgent')
      let y = s.label('Your context', TOP)
      y = s.body('No tool can read your context.', y + 4)
      y = s.label('Your web space', y + 12)
      s.body('No one can open your web space.', y + 4)
    },
    omits: { primary: NO_PRIMARY },
    notes: [TAB_NOTE, 'The context line is the delegated-access plan\'s string (its §6.3). Each section is empty on its own; both are shown empty here.'],
  },
  {
    file: '04-grant-details.svg',
    title: `A web space grant's details (${PLAN} §6.4)`,
    draw: (s) => {
      s.header(undefined, { placeholder: '<grantee>' })
      s.tabBar('myAgent')
      let y = s.layerRow('What it can open', TOP, { muted: '<folder>' })
      y = s.layerRow('What it can do', y, { muted: 'Read and change' })
      y = s.layerRow('Until', y, { muted: '<time>' })
      s.layerRow('Passed on to', y, { muted: '<sub-agent>' })
      s.primaryButton('Revoke', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Titled with the grantee name. "Passed on to" lists each sub-agent, or is absent when there is none (§6.4).', '"Revoke" is the app\'s critical (destructive) button, ButtonType.Critical (§6.4); the kit has no critical style, so it is drawn in the primary tier here. It opens the revoke sheet of agent_access_subtask, which reads "Revoking…" until the sweep is confirmed, or "Already revoked" when the other linked phone revoked it first (P1).'],
  },
  {
    file: '05-host-unreachable.svg',
    title: `Who can read it: host not answering (${PLAN} §6.5)`,
    draw: (s) => {
      s.header('Who can read it')
      s.tabBar('myAgent')
      let y = contextSection(s, TOP)
      y = s.label('Your web space', y + 12)
      y = s.errorNotice('Your web space host is not answering.', y + 4, 'No one can open your files until it is back. Your VTA still decides who may.')
      s.layerRow('<grantee>', y + 8, { muted: 'Opens <folder> until <time>' })
      s.primaryButton('Try again', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'The rows stay below the error. "Try again" re-reads the host status from the VTA (§3.4).', '"Try again" in the primary tier is a mockup choice.'],
  },
  {
    file: '06-your-web-space.svg',
    title: `Your web space (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Your web space')
      s.tabBar('myAgent')
      let y = s.layerRow('Host', TOP, { muted: '<host URL>' })
      y = s.label('Files', y + 12)
      y = s.layerRow('<folder>/', y)
      y = s.layerRow('<file>', y)
      y = s.tertiaryButton('Export', y + 16)
      s.tertiaryButton('Import', y + 8)
    },
    omits: { primary: 'a screen with two equal, rarely used actions, drawn as tertiary buttons (§6.6).' },
    notes: [TAB_NOTE, P2_NOTE, 'Names only, as the VTA reads them from the host; a folder opens to its names, a file row offers "Copy to a group room" only once P3 is built (§6.6, §6.7). Empty: "Your web space is empty."'],
  },
  {
    file: '07-export.svg',
    title: `Export your web space (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Export your web space')
      s.tabBar('myAgent')
      s.body('Your VTA asks your host for a copy of every file. You get a link that works once, for one hour.', TOP)
      s.primaryButton('Export', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, P2_NOTE, 'While the VTA works, the action is replaced by "Your VTA is making your export…" and the existing spinner.'],
  },
  {
    file: '08-export-ready.svg',
    title: `Export your web space: ready (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Export your web space')
      s.tabBar('myAgent')
      s.heading('Your export is ready.', TOP)
      const b = s.primaryButton('Open link', BOTTOM - 56)
      s.secondaryButton('Copy link', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, P2_NOTE, 'The link is on the VTA, never on the host (§3.7). Opened after an hour or a second time, the VTA answers "This link has expired."', 'Rev 7: "Copy link" puts the link on the clipboard without using it, then reads "Link copied. It works once, for one hour." (frame F3c). No "Share": a share target may fetch the link for a preview and use it up (§3.7).'],
  },
  {
    file: '09-export-error.svg',
    title: `Export your web space: error (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Export your web space')
      s.tabBar('myAgent')
      s.errorNotice('Your host could not make the export. Nothing was shared.', TOP)
      s.primaryButton('Export', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, P2_NOTE, '"Export" starts again.'],
  },
  {
    file: '10-import.svg',
    title: `Import a web space (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      const y = s.body('Your VTA copies an export into an empty space at the host you name. Grants are not copied.', TOP)
      const h = s.layerRow('Export address', y + 8, { muted: '<export URL>' })
      s.layerRow('Host address', h, { muted: '<host URL>' })
      s.primaryButton('Import', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, P2_NOTE, 'Done: "Your files are in the new space." Errors: "That space is not empty. Choose an empty one.", "The new host refused the import. Nothing was changed." and "The export could not be checked. Nothing was changed." (§6.6). Rev 4 adds the "Export address" field.'],
  },
  {
    file: '11-room-picker.svg',
    title: `Choose a group room (${PLAN} §6.7)`,
    draw: (s) => {
      copyPicker(s)
    },
    omits: { primary: 'a picker: tapping a room opens the confirm sheet (§6.7).' },
    notes: [TAB_NOTE, P3_NOTE, 'Lists only rooms the person can write to whose host is a community VTC (§3.8).'],
  },
  {
    file: '12-room-picker-empty.svg',
    title: `Choose a group room: empty (${PLAN} §6.7)`,
    draw: (s) => {
      s.header('Choose a group room')
      s.tabBar('myAgent')
      s.body('You are not a member of a group room you can write to.', TOP)
    },
    omits: { primary: 'a picker with nothing to pick; back returns to the file (§6.7).' },
    notes: [TAB_NOTE, P3_NOTE],
  },
  {
    file: '13-copy-confirm.svg',
    title: `Copy to a group room: confirm (${PLAN} §6.7)`,
    draw: (s) => {
      copyPicker(s)
      s.bottomSheet((q, y) => {
        y = q.body('A copy goes to <room>. Members of the group can read it. The file stays in your web space.', y)
        y = q.primaryButton('Copy to room', y + 16)
        return q.secondaryButton('Cancel', y + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, P3_NOTE, 'This copy assumes the recommended answer to the open decision (copy, not reference; §5). While copying, the action reads "Copying…".'],
  },
  {
    file: '14-copy-done.svg',
    title: `Copy to a group room: done (${PLAN} §6.7)`,
    draw: (s) => {
      copyPicker(s)
      s.bottomSheet((q, y) => {
        y = q.body('Copied to <room>.', y)
        return q.primaryButton('Done', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, P3_NOTE],
  },
  {
    file: '15-copy-error.svg',
    title: `Copy to a group room: error (${PLAN} §6.7)`,
    draw: (s) => {
      copyPicker(s)
      s.bottomSheet((q, y) => {
        y = q.errorNotice('The room did not take the copy. Nothing was posted.', y)
        y = q.primaryButton('Try again', y + 16)
        return q.secondaryButton('Cancel', y + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, P3_NOTE, 'Shown too when membership or write access ended since the picker was opened.'],
  },
  {
    file: '16-activity-web-space.svg',
    title: `Activity with web space events (${PLAN} §6.8)`,
    draw: (s) => {
      s.header('Activity')
      s.tabBar('myAgent')
      let y = s.label('Log checked: unchanged', TOP)
      y = s.layerRow('You let <grantee> open <folder>', y + 8, { muted: 'For: <purpose>' })
      y = s.layerRow('<sub-agent>, through <grantee>, can open <folder>', y)
      y = s.layerRow('You revoked <grantee>', y)
      y = s.layerRow('<client> read <category>', y, { muted: 'For: <purpose>' })
      s.body('File opens are not listed.', y + 8)
    },
    omits: { primary: 'a list with no main action (the delegated-access plan, §6.6).' },
    notes: [TAB_NOTE, 'The Activity view of agent_access_subtask, with this plan\'s rows beside its context rows (§6.8). Each row also shows its time.', 'The sub-agent row sits under its parent in the app; the kit draws it flush. No path below the granted folder and no file content is shown.'],
  },
  {
    file: '17-approve-revoked-earlier.svg',
    title: `Approve a request: a grantee revoked earlier (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<grantee>' })
      y = s.layerRow('What for', y, { muted: '<purpose>' })
      y = s.layerRow('What it can open', y, { muted: '<folder>' })
      s.errorNotice('You revoked <grantee> earlier, so your VTA will not give it access again.', y + 8, 'Nothing was shared.')
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Added in Rev 4. Shown when the VTA marks the request subjectRevoked, or answers an approve with it (§3.3, "Revocation records"). No "Approve" and no phone lock; "Done" clears the request.', 'Keyring does not lift the block (§5 item 9).'],
  },
  {
    file: '18-import-unsigned.svg',
    title: `Import a web space: unsigned export (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      s.body('Your VTA copies an export into an empty space at the host you name. Grants are not copied.', TOP)
      s.bottomSheet((q, y) => {
        y = q.errorNotice('This export was not made by your VTA, so it cannot be checked.', y, 'Import it only if you know where it came from.')
        y = q.primaryButton("Don't import", y + 16)
        return q.secondaryButton('Import anyway', y + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, P2_NOTE, 'Added in Rev 4; in Rev 7 the safe answer, "Don\'t import", became the primary action and "Import anyway" the secondary. Nothing is written until "Import anyway" (§3.7). A signature that is present but wrong is the error "The export could not be checked. Nothing was changed.", never this sheet.'],
  },
  {
    file: '19-approve-not-confirmed.svg',
    title: `Approve a request: answer not confirmed (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<grantee>' })
      y = s.layerRow('What for', y, { muted: '<purpose>' })
      y = s.layerRow('What it can open', y, { muted: '<folder>' })
      y = s.layerRow('What it can do', y, { muted: 'Read' })
      y = s.layerRow('For how long', y, { muted: 'For <n> hours' })
      s.errorNotice("We couldn't confirm your answer.", y + 8, 'Check "Who can read it" before trying again.')
      s.primaryButton('Check again', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Added in Rev 7 (frame A1e). Shown after 30 seconds with no confirmation from the VTA: the approval may have landed with only the confirmation lost, so nothing is sent again (§3.4).', '"Check again" reads the request\'s state from the VTA first (frame A1k, the existing spinner) and then shows the approve screen, "Approved.", "Declined.", "This request has expired." or "Answered on your other phone." to match. The same copy as the delegated-access plan\'s not-confirmed state.'],
  },
  {
    file: '20-import-link-used.svg',
    title: `Import a web space: link used or expired (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Import a web space')
      s.tabBar('myAgent')
      s.errorNotice('This link was already used or has expired. Export again.', TOP)
      s.primaryButton('Export again', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, P2_NOTE, 'Added in Rev 7 (frame F5x). The export address was one of the VTA\'s own export links, already fetched once or older than an hour (§3.7). Nothing was written. "Export again" opens "Export your web space".'],
  },
  {
    file: '21-answered-on-other-phone.svg',
    title: `Approve a request: answered on the other phone (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<grantee>' })
      y = s.layerRow('What it can open', y, { muted: '<folder>' })
      y = s.heading('Answered on your other phone.', y + 16)
      s.body('Nothing more to do here.', y + 4)
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Added in Rev 7 (frame A1o, P1, step 7.9). The request was answered on the person\'s other linked phone: the VTA lists it as no longer pending, answered by another device\'s DID (§3.4). "Done" sends nothing; the other phone\'s answer stands.', 'No "Approve" or "Decline". The same copy as the delegated-access plan\'s frame A3o.'],
  },
]

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const f of writeMockups(path.dirname(fileURLToPath(import.meta.url)), MOCKUPS)) console.log(f)
}
