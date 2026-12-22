// The mockups for agent_access_subtask.md, drawn with scripts/plans/mockup-kit. Every visible string is copied
// from the plan's section 6 copy (6.2 to 6.11); text in angle brackets is the plan's own field marker, shown as the
// plan writes it. The files are numbered in the order of the flow walkthroughs (section 6.1); screens 15, 21 to 23 and 25 are not in this plan. Regenerate after any
// change here, to section 6's copy, or to the theme tokens:
//   node --experimental-strip-types docs/plans/camp-keyring-plan/agent_access_subtask/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/camp-keyring-plan/agent_access_subtask/mockups
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { CONTENT_W, HEADER_BOTTOM, TAB_TOP, type Mockup, writeMockups } from '../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../scripts/plans/mockup-kit/tokens.ts'

const PLAN = 'agent_access_subtask'
const TOP = HEADER_BOTTOM + 24
const BOTTOM = TAB_TOP - 64
const TAB_NOTE = 'In the My Agent tab (MyAgentStack.tsx), as the existing HCP screens are; the tab reads "AI agents" when agent connect is on (§6).'
const NO_ACTION = 'a read-only timeline with no action (§6.6).'
const UNSCHEDULED_NOTE = "Not in this plan: unscheduled; drawn so the design is ready (the plan's Appendix)."
const SELECTED = tok('color.primary') as string

type S = Parameters<Mockup['draw']>[0]

const approveRows = (s: S, y: number): number => {
  y = s.layerRow('Who is asking', y, { muted: '<client>, run by <operator>' })
  y = s.layerRow('What for', y, { muted: '<purpose>' })
  y = s.layerRow('What it can read', y, { muted: '<categories>' })
  return s.layerRow('For how long', y, { muted: 'Once, within 10 minutes' })
}

const activityRows = (s: S, y: number): number => {
  y = s.layerRow('<client> read <category>', y, { muted: 'For: <purpose>' })
  y = s.layerRow('<sub-agent>, through <client>, read <category>', y, { muted: 'For: <purpose>' })
  y = s.layerRow('You approved <client>', y)
  return s.layerRow('<client> was told access ended', y)
}

const settingsRows = (s: S): number => {
  let y = s.label('Your VTA enforces these', TOP)
  y = s.layerRow('Never give my context to', y, { muted: 'None' })
  y = s.layerRow('Ask me before my VTA runs', y, { muted: 'None' })
  y = s.label('Connected tools are asked to follow these', y + 10)
  y = s.layerRow('Share', y, { muted: 'On its own' })
  y = s.layerRow('Sign', y, { muted: 'Needs my approval' })
  return s.layerRow('Transact', y, { muted: 'Never' })
}

export const MOCKUPS: Mockup[] = [
  {
    file: '01-approve-request.svg',
    title: `Approve a request (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = approveRows(s, TOP)
      s.body('Approving lets this tool read what is listed, for this purpose. What it does with what it reads is up to the tool.', y + 8)
      const b = s.primaryButton('Approve', BOTTOM - 56)
      s.secondaryButton('Decline', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, '"For how long" shows "Once, within 10 minutes" for a one-use request or "For <n> hours" for a timed one (§6.2).', 'Approve asks for the phone lock first. A screen reader reads each row as "label, value".'],
  },
  {
    file: '02-approve-sending.svg',
    title: `Approve a request: sending the answer (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = approveRows(s, TOP)
      s.body('Sending your answer to your VTA…', y + 8)
    },
    omits: { primary: 'while the answer is on its way, "Approve" and "Decline" are shown disabled (greyed, not tappable) with the existing spinner beside the line; the kit has no disabled button, so they are left out here (§6.2).' },
    notes: [TAB_NOTE, 'After 30 seconds with no confirmation from the VTA, the not-confirmed state replaces this (screen 6).'],
  },
  {
    file: '03-approve-approved.svg',
    title: `Approve a request: approved (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = s.heading('Approved.', TOP)
      s.body('<client> can read what is listed until <time>.', y + 8)
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Shown only once the VTA confirms the grant is issued (§3.2). "Done" returns to the screen the person came from.'],
  },
  {
    file: '04-approve-declined.svg',
    title: `Approve a request: declined (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = s.heading('Declined.', TOP)
      s.body('Nothing was shared.', y + 8)
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Shown after "Decline" (§6.2). Back without answering leaves the request pending until it expires.'],
  },
  {
    file: '05-approve-expired.svg',
    title: `Approve a request: expired (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      s.errorNotice('This request has expired.', TOP, 'Nothing was shared.')
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'No answer by the request expiry counts as declined; Keyring sends nothing (§3.2).'],
  },
  {
    file: '06-approve-not-sent.svg',
    title: `Approve a request: the answer could not be confirmed (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = s.errorNotice("We couldn't confirm your answer.", TOP, 'Check "Who can read it" before trying again.')
      approveRows(s, y + 12)
      s.primaryButton('Check again', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'The answer may have reached the VTA with only its confirmation lost, so nothing is re-sent from here. "Check again" first reads the request from the VTA: still waiting opens screen 1 again; approved shows screen 3; declined screen 4; expired screen 5 (§6.2). While it reads, the button reads "Checking…".'],
  },
  {
    file: '07-safety-settings.svg',
    title: `Safety settings (${PLAN} §6.4)`,
    draw: (s) => {
      s.header('Safety settings')
      s.tabBar('myAgent')
      const y = settingsRows(s)
      s.body('A tool that says it follows your rules is asked, not enforced. Your VTA cannot see what it does.', y + 8)
      s.primaryButton('Save', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Share, Sign and Transact each read "On its own", "Needs my approval" or "Never"; the values shown are examples. "None" is the empty state of the first two rows.', 'Section labels in the muted label style are a mockup choice. Each row opens a picker for its value. While saving, the action reads "Saving…".'],
  },
  {
    file: '08-safety-settings-error.svg',
    title: `Safety settings: not saved (${PLAN} §6.4)`,
    draw: (s) => {
      s.header('Safety settings')
      s.tabBar('myAgent')
      const y = s.errorNotice('Your VTA did not save this. Nothing changed.', TOP)
      s.placeholder(y + 12, [CONTENT_W * 0.7, CONTENT_W * 0.6, CONTENT_W * 0.7, CONTENT_W * 0.5])
      s.primaryButton('Save', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'The grey bars stand for the rows of screen 7, showing the old values the VTA lists back (§3.4).'],
  },
  {
    file: '09-revoke-done.svg',
    title: `Revoke: done (${PLAN} §6.5)`,
    draw: (s) => {
      s.header(undefined, { placeholder: '<client>' })
      s.tabBar('myAgent')
      s.bottomSheet((q, y) => {
        y = q.body('Revoked. Its next request will be refused.', y)
        y = q.body('Work it already started is not guaranteed to stop.', y + 8)
        y = q.body('"<client>" was told at <time>.', y + 8)
        return q.primaryButton('Done', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'In the existing revoke sheet over the grant details, which are titled with the client name. The third line is the told line (hcp/copy.ts, without its old leading "Revoked."); the not-told line replaces it when the notice was not delivered (§6.5). Shown only after a full listing confirms; until then the sheet reads "Revoking "<client>"…".'],
  },
  {
    file: '10-revoke-incomplete.svg',
    title: `Revoke incomplete (${PLAN} §6.5)`,
    draw: (s) => {
      s.header(undefined, { placeholder: '<client>' })
      s.tabBar('myAgent')
      s.bottomSheet((q, y) => {
        y = q.heading('Revoke incomplete', y)
        y = q.body('These still have access:', y + 8)
        y = q.placeholder(y + 12, [CONTENT_W * 0.6, CONTENT_W * 0.5])
        y = q.body('Work it already started is not guaranteed to stop.', y + 12)
        const b = q.primaryButton('Try again', y + 16)
        return q.secondaryButton('Close', b + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'The grey bars stand for one row per remaining entry, by its name (§3.5). The grant row reads "Revoke incomplete" in Who can read it until a sweep completes; "Close" leaves it so (§6.5).'],
  },
  {
    file: '11-activity.svg',
    title: `Activity (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Activity')
      s.tabBar('myAgent')
      const y = s.label('Log checked: unchanged', TOP)
      activityRows(s, y + 8)
    },
    omits: { primary: NO_ACTION },
    notes: [TAB_NOTE, 'Each row also shows its time. Filtered per tool and per grant. No content that was read is ever shown (§3.6).'],
  },
  {
    file: '12-activity-empty.svg',
    title: `Activity: empty (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Activity')
      s.tabBar('myAgent')
      s.body('Nothing has been read yet.', TOP)
    },
    omits: { primary: NO_ACTION },
    notes: [TAB_NOTE, 'No check line is shown when there is nothing to check.'],
  },
  {
    file: '13-activity-check-failed.svg',
    title: `Activity: the log check failed (${PLAN} §6.6)`,
    draw: (s) => {
      s.header('Activity')
      s.tabBar('myAgent')
      const y = s.errorNotice('This log could not be checked.', TOP, 'Entries may be missing or changed.')
      activityRows(s, y + 12)
    },
    omits: { primary: NO_ACTION },
    notes: [TAB_NOTE, 'A failed check never hides entries: the rows stay below the error (§3.6).'],
  },
  {
    file: '14-guided-start.svg',
    title: `Guided start: first page (${PLAN} §6.7)`,
    draw: (s) => {
      s.header('What Keyring protects')
      s.tabBar('myAgent')
      s.body('Keyring approves and ends what your tools can read through your VTA. It cannot control what a tool does elsewhere.', TOP)
      s.primaryButton('Continue', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'Later pages reuse screens 1 to 5 for a first request from the demo client, and screen 9 for the practice revoke (§6.7).'],
  },
  {
    file: '15-key-view.svg',
    title: `Keys on your VTA (${PLAN} §6.8)`,
    draw: (s) => {
      s.header('Keys on your VTA')
      s.tabBar('myAgent')
      const y = s.layerRow('<key>', TOP, { muted: 'Used by: <name>' })
      s.layerRow('<key>', y, { muted: 'Used by: <name>' })
    },
    omits: { primary: 'read-only, with no action (§6.8).' },
    notes: [TAB_NOTE, UNSCHEDULED_NOTE, 'Empty: "No other keys yet." in place of the rows (§6.8).'],
  },
  {
    file: '16-approve-action.svg',
    title: `Approve a request: an action (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<client>, run by <operator>' })
      y = s.layerRow('What it will do', y, { muted: '<action>' })
      y = s.layerRow('Sent to', y, { muted: '<recipient>, as the tool states it. Not checked.' })
      y = s.layerRow('What it sends', y, { muted: '<items>' })
      y = s.layerRow('When', y, { muted: 'Once, within 10 minutes' })
      s.body('Approving lets this tool do this once.', y + 8)
      const b = s.primaryButton('Approve', BOTTOM - 56)
      s.secondaryButton('Decline', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, 'The action variant (§3.2, §6.2), on the VTA\'s consent request for the grant. "Sent to" is split from a trailing "Sent to:" line of the purpose and is the tool\'s own statement, so it always reads "as the tool states it. Not checked."; with none it reads "Not stated by the tool".', 'Approve asks for the phone lock first. Sending, declined, expired and not-sent are screens 2 to 6 with these rows.'],
  },
  {
    file: '17-approved-set-limits.svg',
    title: `Approve a request: approved, a client's first approval (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = s.heading('Approved.', TOP)
      s.body('<client> can read what is listed until <time>.', y + 8)
      const b = s.primaryButton('Done', BOTTOM - 56)
      s.secondaryButton('Set what tools may do', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, 'Screen 3 with a second action, shown only on the first approval of a client the person has not approved before (§6.2). It opens screen 18.'],
  },
  {
    file: '18-choose-limits.svg',
    title: `Choose simple limits (${PLAN} §6.4)`,
    draw: (s) => {
      s.header('Choose simple limits')
      s.tabBar('myAgent')
      let y = s.layerRow('Ask me first', TOP, { muted: 'Share, sign and transact need my approval', outline: SELECTED })
      y = s.layerRow('Read-only helpers', y + 8, { muted: 'Share needs my approval. Sign and transact: never' })
      y = s.layerRow('Trusted helpers', y + 8, { muted: 'Share on their own. Sign and transact need my approval' })
      s.body('Tools are asked to follow these, not forced. You can change each one in Safety settings.', y + 12)
      const b = s.primaryButton('Use these', BOTTOM - 56)
      s.secondaryButton('Not now', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, 'The outlined example is selected; "Ask me first" is the default (§6.4). Reached from Safety settings, from screen 17 and from the guided start.', '"Use these" writes the three directives and reads "Saving…"; errors as screen 8.'],
  },
  {
    file: '19-who-can-read-it.svg',
    title: `Who can read it (${PLAN} §6.3)`,
    draw: (s) => {
      s.header('Who can read it')
      s.tabBar('myAgent')
      let y = s.label('Your context', TOP)
      y = s.layerRow('<client>', y, { muted: 'Reads <categories> until <time>' })
      y = s.layerRow('<sub-agent>, through <client>', y, { muted: 'Reads <categories> until <time>' })
      s.layerRow('<client>', y, { muted: 'Revoke incomplete' })
    },
    omits: { primary: 'no main action; a row opens its details (§6.3).' },
    notes: [TAB_NOTE, 'The one grant screen of the grant layer (§3.3). A sub-agent row is indented under its parent; another grant type adds its own section below. Row states "Revoking…" and "Revoke incomplete" (§6.3).'],
  },
  {
    file: '20-who-can-read-it-empty.svg',
    title: `Who can read it: empty (${PLAN} §6.3)`,
    draw: (s) => {
      s.header('Who can read it')
      s.tabBar('myAgent')
      const y = s.label('Your context', TOP)
      s.body('No tool can read your context.', y + 8)
    },
    omits: { primary: 'no main action (§6.3).' },
    notes: [TAB_NOTE, 'Each section is empty on its own (§6.3).'],
  },
  {
    file: '21-approve-write.svg',
    title: `Approve a request: read and add notes (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<client>, run by <operator>' })
      y = s.layerRow('What for', y, { muted: '<purpose>' })
      y = s.layerRow('What it can read and add notes to', y, { muted: '<categories>' })
      y = s.layerRow('For how long', y, { muted: 'For <n> hours' })
      s.body('Approving lets this tool read what is listed and add notes to it, for this purpose. You can review what it adds.', y + 8)
      const b = s.primaryButton('Approve', BOTTOM - 56)
      s.secondaryButton('Decline', b + 12)
    },
    omits: {},
    notes: [TAB_NOTE, UNSCHEDULED_NOTE, 'The write variant (§3.10, §6.2). Approved reads "<client> can read and add notes to what is listed until <time>." on screen 3.', 'Approve asks for the phone lock first.'],
  },
  {
    file: '22-what-tools-added.svg',
    title: `What tools added (${PLAN} §6.10)`,
    draw: (s) => {
      s.header('What tools added')
      s.tabBar('myAgent')
      const y = s.layerRow('<note>', TOP, { muted: 'Added by <client>' })
      s.layerRow('<note>', y, { muted: 'Added by <client>. Only you can see this.' })
      s.bottomSheet((q, y2) => {
        y2 = q.body('<note>', y2)
        y2 = q.body('Added by <client>', y2 + 8)
        const b = q.primaryButton('Confirm', y2 + 16)
        return q.secondaryButton('Reject', b + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, UNSCHEDULED_NOTE, 'The sheet of the tapped row. For a note only the person can see, the primary action reads "Add to my profile" (§6.10). Each row also shows its time.', 'Empty: "Nothing to review. Notes a tool adds show here." While sending, both actions are disabled and read "Saving…".'],
  },
  {
    file: '23-what-tools-added-conflict.svg',
    title: `What tools added: the note changed meanwhile (${PLAN} §6.10)`,
    draw: (s) => {
      s.header('What tools added')
      s.tabBar('myAgent')
      s.bottomSheet((q, y) => {
        y = q.errorNotice('This note changed after you opened it. Nothing was confirmed or rejected.', y, 'Look at it again, then choose.')
        const b = q.primaryButton('Look again', y + 16)
        return q.secondaryButton('Close', b + 12)
      })
    },
    omits: {},
    notes: [TAB_NOTE, UNSCHEDULED_NOTE, 'The VTA answered with a version conflict and changed nothing (§3.10). "Look again" lists the notes again; "Close" returns to the list.'],
  },
  {
    file: '24-reconnect-refused.svg',
    title: `Connect an agent: refused, revoked before (${PLAN} §6.11)`,
    draw: (s) => {
      s.header('Connect an agent')
      s.tabBar('myAgent')
      const y = s.errorNotice('This agent was revoked. Your VTA will not let it back in.', TOP, 'To give it access again, connect it as a new agent.')
      s.primaryButton('Done', y + 16)
    },
    omits: {},
    notes: [TAB_NOTE, 'The VTA refused to enrol an agent it holds a revocation record for (subjectRevoked, §3.5 step 5). Nothing was connected. A VTA without revocation records connects it as before.'],
  },
  {
    file: '25-what-tools-added-limit.svg',
    title: `What tools added: a tool reached its limit (${PLAN} §6.10)`,
    draw: (s) => {
      s.header('What tools added')
      s.tabBar('myAgent')
      let y = s.errorNotice('<client> has added as many notes as your VTA allows.', TOP, 'It can add more after you reject some of its notes.')
      y = s.layerRow('<note>', y + 8, { muted: 'Added by <client>' })
      s.layerRow('<note>', y, { muted: 'Added by <client>' })
    },
    omits: { primary: 'no main action; a row opens its sheet (§6.10).' },
    notes: [TAB_NOTE, UNSCHEDULED_NOTE, 'Shown when the VTA has refused a note from that tool because it holds the most notes one tool may keep (§3.10). The rows are screen 22\'s.'],
  },
  {
    file: '26-answered-elsewhere.svg',
    title: `Approve a request: answered on the other phone (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      const y = s.heading('Answered on your other phone.', TOP)
      s.body('Nothing more to do here.', y + 8)
      s.primaryButton('Done', BOTTOM)
    },
    omits: {},
    notes: [TAB_NOTE, 'A second linked phone opening a request the first already answered: no "Approve" or "Decline" is shown (§6.2, frame A3o). Keyring reads the request from the VTA before it shows the approve controls.'],
  },
  {
    file: '27-already-revoked.svg',
    title: `Revoke: already revoked (${PLAN} §6.5)`,
    draw: (s) => {
      s.header(undefined, { placeholder: '<client>' })
      s.tabBar('myAgent')
      s.bottomSheet((q, y) => {
        y = q.heading('Already revoked', y)
        y = q.body('Access for "<client>" was already revoked, for example from your other phone. Nothing more to do.', y + 8)
        return q.primaryButton('Done', y + 16)
      })
    },
    omits: {},
    notes: [TAB_NOTE, 'In the revoke sheet over the grant details, when the VTA lists the grant as revoked before this phone revokes it (§6.5, frame D2o). Nothing is sent; the row leaves Who can read it.'],
  },
  {
    file: '28-who-can-read-it-revoke.svg',
    title: `Who can read it: revoke from the list (${PLAN} §6.3)`,
    draw: (s) => {
      s.header('Who can read it')
      s.tabBar('myAgent')
      let y = s.label('Your context', TOP)
      y = s.layerRow('<client>', y, { muted: 'Reads <categories> until <time>' })
      y = s.tertiaryButton('Revoke', y)
      y = s.layerRow('<client>', y + 8, { muted: 'Revoking…' })
    },
    omits: { primary: 'no main action; each active row carries its own "Revoke" (§6.3).' },
    notes: [TAB_NOTE, 'One tap on a row\'s "Revoke" opens the same revoke sheet as the details (frame D1), which asks once more because a revoke cannot be undone (§6.3, frame D0r). A row that is revoking shows no "Revoke"; screen readers also offer "Revoke" as the row\'s action.'],
  },
  {
    file: '29-approve-write-refused.svg',
    title: `Approve a request: asks to add notes, not approvable (${PLAN} §6.2)`,
    draw: (s) => {
      s.header('Approve a request')
      s.tabBar('myAgent')
      let y = s.layerRow('Who is asking', TOP, { muted: '<client>, run by <operator>' })
      y = s.layerRow('What for', y, { muted: '<purpose>' })
      y = s.layerRow('What it asks to read and add notes to', y, { muted: '<categories>' })
      y = s.layerRow('For how long', y, { muted: 'For <n> hours' })
      s.body('Keyring cannot yet let a tool add notes.', y + 8)
      s.secondaryButton('Decline', BOTTOM - 56)
    },
    omits: { primary: 'the request cannot be approved, so there is no "Approve" (§3.2, §6.2).' },
    notes: [TAB_NOTE, 'A context request that asks to write (§3.2, §6.2, frame B4). "Decline" is the only action and asks for no phone lock.'],
  },
]

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const f of writeMockups(path.dirname(fileURLToPath(import.meta.url)), MOCKUPS)) console.log(f)
}
