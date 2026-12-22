// The Keyring mockups for agent-control-room-plan.md (the Control room developer screens, §6.3 and Flows E and F of
// §6.1), drawn with scripts/plans/mockup-kit. Every visible string is copied from §6.0, §6.1, §6.3 or §6.5 of the
// plan; `<…>` stand-ins mark what the plan does not define. All data is §6.0's invented example set: Ana (the viewer)
// and Ben, agents agent-3, agent-5, agent-7 and agent-9, three example plans, 2030 dates; "now" is 1 Apr 2030, 09:40.
// A few controls the kit has no component for (a switch, a tick box, a picker field) are drawn here from the theme
// tokens; the notes say which. Frames 13 to 52 come from collab-earlier.ts and ../web-mockups/collab-*.ts (2026-12-22).
// Regenerate after any change here, to section 6's copy, or to the theme tokens:
//   node --experimental-strip-types docs/plans/agent-control-room-plan/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/agent-control-room-plan/mockups
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { CONTENT_W, CONTENT_X, HEADER_BOTTOM, type Mockup, type Screen, writeMockups } from '../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../scripts/plans/mockup-kit/tokens.ts'

import { COLLAB_KEYRING } from '../web-mockups/collab-screens.ts'
import { CR, EARLIER_NAMES } from './collab-earlier.ts'

const PLAN = 'agent-control-room-plan'
const TOP = HEADER_BOTTOM + 24
/** Where the last control starts: no tab bar on these screens, so near the bottom of the phone. */
const BOTTOM = 800 - 34 - 64
const ABOVE_TABS = 'every Control room screen is pushed from Settings, above the tab navigator (§6.3).'
const RIGHT = CONTENT_X + CONTENT_W

const INK = tok('button.primary.fill') as string
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string

/** A section title inside a screen: bold body text (a mockup choice; §6.3 names the sections, not their style). */
const section = (s: Screen, name: string, y: number): number => s.text(name, y, { bold: true, lineHeight: 24 })

const chevron = (s: Screen, cy: number): void => {
  s.parts.push(`<path d="M${RIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`)
}

const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }

const tickBox = (s: Screen, x: number, y: number, on: boolean): void => {
  s.parts.push(`<rect x="${x}" y="${y}" width="22" height="22" rx="5" fill="${on ? INK : 'none'}" stroke="${on ? INK : MUTED}" stroke-width="2"/>`)
  if (on) s.parts.push(`<path d="M${x + 5} ${y + 11.5} l4 4 l8 -9" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`)
}

const switchMark = (s: Screen, y: number, on: boolean): void => {
  const x = RIGHT - 44
  s.parts.push(`<rect x="${x}" y="${y}" width="44" height="26" rx="13" fill="${on ? INK : SOFT}"/>`, `<ellipse cx="${on ? x + 31 : x + 13}" cy="${y + 13}" rx="10" ry="10" fill="#FFFFFF"/>`)
}

/** A picker field: its label, then a bordered box with the value and a down chevron (or a calendar mark). */
const picker = (s: Screen, label: string, value: string, y: number, mark: 'down' | 'calendar' = 'down'): number => {
  const yy = s.label(label, y) + 4
  s.parts.push(`<rect x="${CONTENT_X}" y="${yy}" width="${CONTENT_W}" height="48" rx="8" fill="${tok('color.modalBackground')}" stroke="${MUTED}" stroke-width="1.5"/>`)
  s.text(value, yy + 12, { x: CONTENT_X + 14, width: CONTENT_W - 60 })
  s.parts.push(mark === 'down'
    ? `<path d="M${RIGHT - 26} ${yy + 21} l6 6 l6 -6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
    : `<rect x="${RIGHT - 32}" y="${yy + 14}" width="18" height="18" rx="3" fill="none" stroke="${INK}" stroke-width="1.8"/><path d="M${RIGHT - 32} ${yy + 20} h18 M${RIGHT - 28} ${yy + 11} v5 M${RIGHT - 18} ${yy + 11} v5" stroke="${INK}" stroke-width="1.8"/>`)
  return yy + 48
}

export const MOCKUPS: Mockup[] = [
  {
    file: '01-developer-switch.svg',
    title: `Developer options: the "Control room" switch (${PLAN} §6.3, Flow F0d)`,
    draw: (s) => {
      s.header('Developer options')
      let y = s.placeholder(TOP, [200, 120]) + 18
      y = s.placeholder(y, [180, 140]) + 18
      const start = y
      s.text('Control room', y + 8, { bold: true, width: CONTENT_W - 60 })
      s.text('Plan status and agent controls (for developers)', y + 34, { color: MUTED, width: CONTENT_W - 60, lineHeight: 24 })
      switchMark(s, start + 14, false)
    },
    omits: { tabBar: ABOVE_TABS, primary: 'the new row is a switch (§6.3); the screen has no main action.' },
    notes: ['The header keeps the existing screen\'s own title, "Developer options" (Screens.Developer). The grey bars stand for its existing rows, unchanged; the new row is added below them.', 'The switch is drawn from the theme tokens (the kit has none). It is off until turned on; on, My Agent → AI agents gains the "Control room" row (F0d → F0).'],
  },





  {
    file: '07-invite-agent.svg',
    title: `Invite an agent: after scanning (${PLAN} §6.3, Flow E1)`,
    draw: (s) => {
      s.header('Invite an agent')
      let y = s.body("Scan the code your agent's machine shows, or paste it.", TOP) + 14
      y = picker(s, 'Plan', 'Example plan', y) + 14
      y = s.label('Steps', y) + 4
      const rows: [string, boolean][] = [['7.18 People room · Ready', true], ['7.19 Cloud take-in · Blocked', true], ['7.20 Open interface · Ready', true]]
      s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${rows.length * 44}" rx="8" fill="${tok('color.modalBackground')}" stroke="${MUTED}" stroke-width="1.5"/>`)
      rows.forEach(([l, on], i) => {
        const ry = y + i * 44
        if (i) s.parts.push(`<line x1="${CONTENT_X + 12}" y1="${ry}" x2="${RIGHT - 12}" y2="${ry}" stroke="${SOFT}"/>`)
        tickBox(s, CONTENT_X + 12, ry + 11, on)
        s.text(l, ry + 10, { x: CONTENT_X + 46, width: CONTENT_W - 56, size: 16 })
      })
      y += rows.length * 44 + 14
      const top = y
      y = s.text('May merge into the feature branch', y + 4, { bold: true, width: CONTENT_W - 64, lineHeight: 24 }) + 2
      switchMark(s, top + 12, false)
      y = s.text('Off: its PRs wait for another agent or a person to merge them.', y, { size: 14, color: MUTED, width: CONTENT_W - 64 }) + 12
      picker(s, 'Until', '2 Apr 2030', y, 'calendar')
      s.primaryButton('Continue', BOTTOM)
    },
    omits: { tabBar: ABOVE_TABS },
    notes: ['Maintainers only. Shown after the code is scanned or pasted; the camera is not drawn.', 'Pickers, tick boxes and the switch are drawn from the theme tokens (the kit has none). The merge switch is off, with its off line; on, the line reads "On: it may merge its PRs into feat/<plan> once the merge gate passes." "Until" defaults to the plan\'s deadline, at most 7 days ahead.', '"Continue" shows "Waiting for the approval request…" until the VTA\'s consent request arrives, then 08; after 60 s, "The approval request didn\'t arrive." with "Try again" and "Cancel" (§6.3, step 7.24).'],
  },
  {
    file: '08-approve.svg',
    title: `Approve: the agent's limits (${PLAN} §6.3, Flow E2)`,
    draw: (s) => {
      s.header('Approve')
      let y = s.heading('Let agent-9 work on Example plan?', TOP) + 10
      y = s.body('It may: build steps 7.18–7.20', y) + 4
      y = s.body('It may not merge', y) + 4
      y = s.body('Until 2 Apr 2030', y) + 4
      y = s.body("Runs on Ana's machine 2 with Ana's Claude login", y) + 4
      y = s.body('Commits as Ana <ana@example.com>', y) + 12
      s.body('You can revoke it at any time.', y)
      const b = s.primaryButton('Approve', BOTTOM - 72)
      s.secondaryButton('Decline', b + 12)
    },
    omits: { tabBar: ABOVE_TABS },
    notes: ['With merging allowed the second line reads "It may merge into feat/<plan>".', '"Approve" approves the HCP grant and signs the VDC with the person\'s VTA. "Decline" grants nothing; the agent\'s machine prints "Declined".'],
  },
  {
    file: '09-invite-expired.svg',
    title: `Invite an agent: invitation expired (${PLAN} §6.3, Flow E2x)`,
    draw: (s) => {
      s.header('Invite an agent')
      s.errorNotice('This invitation has expired.', TOP, "Ask for a new code on the agent's machine.")
      s.primaryButton('Scan again', BOTTOM)
    },
    omits: { tabBar: ABOVE_TABS },
    notes: ['Nothing was granted. "Scan again" returns to 07.'],
  },

  {
    file: '11-not-on-roster.svg',
    title: `Control room: not on a roster (${PLAN} §6.3, Flow F1n)`,
    draw: (s) => {
      s.header('Control room')
      s.body("You're not on any plan's roster yet. Ask a maintainer to add you.", TOP)
    },
    omits: { tabBar: ABOVE_TABS, primary: 'the plan defines no action here (§6.3: "none"); the person goes back.' },
    notes: ['The empty state of 02. Nothing is sent.'],
  },
  {
    file: '12-decision-batch.svg',
    title: `Decisions: read each, then accept the batch (${PLAN} §6.2, §6.3, Flow F4d)`,
    draw: (s) => {
      s.header('Decisions')
      let y = s.body('4 decisions to accept or reject.', TOP) + 10
      const items: [string, string, string][] = [
        ['7.7 · Requests expire after 10 minutes.', 'Why: time for a slow passkey prompt.', 'If wrong: use 5 minutes.'],
        ["7.9 · Deny the runner's folder by path.", 'Why: a pattern missed a renamed folder.', 'If wrong: one user per slot.'],
        ['7.12 · Restack by merging, not rebasing.', 'Why: commits stay as signed.', 'If wrong: rebase only wip/ branches.'],
        ['7.13 · Read usage every 60 s.', 'Why: it matches the heartbeat.', 'If wrong: read it on each result.'],
      ]
      items.forEach(([d, why, fb], k) => {
        y = s.text(d, y + 4, { bold: true, size: 15, lineHeight: 21 })
        y = s.text(why, y + 2, { size: 14, color: MUTED, lineHeight: 19 })
        y = s.text(fb, y, { size: 14, color: MUTED, lineHeight: 19 })
        y = s.text('Reject on GitHub', y + 2, { size: 14, bold: true, color: INK }) + 6
        if (k < items.length - 1) rule(s, y + 2)
        y += 8
      })
      const b = s.primaryButton('Accept 4 decisions', BOTTOM - 72)
      s.secondaryButton('Open on the board', b + 12)
    },
    omits: { tabBar: ABOVE_TABS },
    notes: ['Opened by "Review decisions" on a "Needs you" row (06); a batch is never accepted from the row, so each decision is read first. Maintainers only.', '"Accept 4 decisions" signs one accept-decisions request for the batch through the person\'s VTA (step 7.23). "Reject on GitHub" opens the entry\'s line in its PR in the browser; a rejected decision drops out of the batch.'],
  },
]

/** The frames added on 2026-12-22 (2026-12-22-al.md): 13 to 17 from collab-earlier.ts, 18 to 52 from the collab-*.ts
 * modules in ../web-mockups/ (their names there are in collab-screens.ts). Brendan's 02 to 06 and 10, drawn for the first
 * design, are replaced by them; 03 was dropped. */
MOCKUPS.push(
  ...EARLIER_NAMES.map(([src, file]) => {
    const m = CR.find((c) => c.file === src)
    if (!m) throw new Error(`no frame ${src} in collab-earlier.ts`)
    return { ...m, file }
  }),
  ...COLLAB_KEYRING,
)

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const out = writeMockups(path.dirname(fileURLToPath(import.meta.url)), MOCKUPS)
  console.log(`${out.length} mockup(s) written`)
}
