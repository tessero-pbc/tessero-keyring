// The Keyring mockups for agent-control-room-plan.md (the Control room developer screens, §6.3 and Flows E and F of
// §6.1), drawn with scripts/plans/mockup-kit. Every visible string is copied from §6.0, §6.1, §6.3 or §6.5 of the
// plan; `<…>` stand-ins mark what the plan does not define. All data is §6.0's invented example set: Ana (the viewer)
// and Ben, agents agent-3, agent-5, agent-7 and agent-9, three example plans, 2030 dates; "now" is 1 Apr 2030, 09:40.
// A few controls the kit has no component for (a switch, a radio, a tick box, a picker field, a row's own button, a
// destructive button, a banner with a button) are drawn here from the theme tokens; the notes say which.
// Regenerate after any change here, to section 6's copy, or to the theme tokens:
//   node --experimental-strip-types docs/plans/agent-control-room-plan/mockups/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/agent-control-room-plan/mockups
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, type Mockup, type Screen, textWidth, writeMockups } from '../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../scripts/plans/mockup-kit/tokens.ts'

const PLAN = 'agent-control-room-plan'
const TOP = HEADER_BOTTOM + 24
/** Where the last control starts: no tab bar on these screens, so near the bottom of the phone. */
const BOTTOM = 800 - 34 - 64
const ABOVE_TABS = 'every Control room screen is pushed from Settings, above the tab navigator (§6.3).'
const RIGHT = CONTENT_X + CONTENT_W

const INK = tok('button.primary.fill') as string
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const ERROR = tok('color.error') as string

/** A section title inside a screen: bold body text (a mockup choice; §6.3 names the sections, not their style). */
const section = (s: Screen, name: string, y: number): number => s.text(name, y, { bold: true, lineHeight: 24 })

/** A row's own action button, right-aligned, 44 tall, in the primary button's fill (not a kit component). */
const rowAction = (s: Screen, label: string, y: number): void => {
  const w = Math.ceil(textWidth(label, 16, true) + 22)
  s.parts.push(
    `<rect x="${RIGHT - w}" y="${y}" width="${w}" height="44" rx="${tok('button.primary.radius')}" fill="${INK}"/>`,
    `<text x="${RIGHT - w / 2}" y="${y + 27.5}" font-size="16" font-weight="600" fill="${tok('button.primary.text')}" text-anchor="middle">${esc(label)}</text>`,
  )
}

const chevron = (s: Screen, cy: number): void => {
  s.parts.push(`<path d="M${RIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`)
}

const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }

/** A "Needs you" row (§6.3): subject, a chevron, then plan and age with the row's primary action. Returns its bottom. */
const needsRow = (s: Screen, subject: string, facts: string, action: string, y: number, last = false, gap = 12): number => {
  const end = s.text(subject, y, { width: CONTENT_W - 24, lineHeight: 24 })
  chevron(s, y + 12)
  const bw = Math.ceil(textWidth(action, 16, true) + 22)
  // the facts beside the button: one line centred on it, or two lines filling its height
  const by = end + 4
  const one = textWidth(facts, 14) <= CONTENT_W - bw - 12
  // two lines break after the plan's name ("Another example plan" / "1 h 40 min"), never inside an age
  const cut = facts.indexOf(' · ')
  const fo = { size: 14, color: MUTED, width: CONTENT_W - bw - 12, lineHeight: 19 }
  if (one || cut < 0) s.text(facts, one ? by + 13 : by + 3, fo)
  else s.text(facts.slice(cut + 3), s.text(facts.slice(0, cut), by + 3, fo), fo)
  rowAction(s, action, by)
  const bottom = by + 44 + gap
  if (!last) rule(s, bottom)
  return bottom + gap
}

/** A plan row: name, its status chip as text on the right, and its counts. Returns its bottom. */
const planRow = (s: Screen, name: string, chip: string, counts: string, y: number): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 110 })
  s.text(chip, y + 2, { size: 14, bold: true, color: MUTED, x: RIGHT - 24 - textWidth(chip, 14, true), width: textWidth(chip, 14, true) + 4 })
  chevron(s, y + 12)
  const end = s.text(counts, y + 26, { size: 14, color: MUTED })
  return end + 14
}

/** The one line for items others own (§6.3), which opens the board. Returns its bottom. */
const team = (s: Screen, y: number): number => {
  const end = s.text('Team: 1 item owned by others', y + 10, { color: MUTED, width: CONTENT_W - 24 })
  chevron(s, y + 22)
  return end + 10
}

const Q76 = 'Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?'
const PR57 = 'PR #57 crosses a security boundary and needs your read.'

/** The Control room home's content from `y` (02, and the cached copy under 10's banner). */
const home = (s: Screen, y: number, o: { pause?: boolean; maxY?: number } = {}): void => {
  const all = 'See all 5'
  s.text(all, y, { size: 16, bold: true, x: RIGHT - 18 - textWidth(all, 16, true), width: textWidth(all, 16, true) + 4 })
  chevron(s, y + 12)
  y = section(s, 'Needs you', y) + 8
  y = needsRow(s, Q76, 'Example plan · 25 min', 'Accept assumption', y)
  y = needsRow(s, PR57, 'Another example plan · 50 min', 'Read on GitHub', y)
  y = team(s, y) + 14
  y = section(s, 'Plans', y) + 8
  // under 10's banner the list scrolls: rows that would run past the screen are not drawn
  const rows: [string, string, string][] = [
    ['Another example plan', 'At risk', '2 need you · 1 agent working'],
    ['Example plan', 'On track', '3 need you · 2 agents working'],
    ['Third example plan', 'No deadline', '1 needs you · No agents working'],
  ]
  for (const [n, c, k] of rows) {
    if (o.maxY !== undefined && y + 50 > o.maxY) break
    y = planRow(s, n, c, k, y)
  }
  if (o.pause) s.secondaryButton('Pause…', y + 8)
}

const radio = (s: Screen, label: string, y: number, on: boolean, x = CONTENT_X, w = CONTENT_W): number => {
  s.parts.push(
    `<rect x="${x}" y="${y}" width="${w}" height="52" rx="10" fill="none" stroke="${on ? INK : SOFT}" stroke-width="${on ? 2 : 1.5}"/>`,
    `<ellipse cx="${x + 24}" cy="${y + 26}" rx="10" ry="10" fill="none" stroke="${on ? INK : MUTED}" stroke-width="2"/>`,
  )
  if (on) s.parts.push(`<ellipse cx="${x + 24}" cy="${y + 26}" rx="5" ry="5" fill="${INK}"/>`)
  s.text(label, y + 14, { x: x + 44, width: w - 56, bold: on })
  return y + 52
}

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
    file: '02-control-room.svg',
    title: `Control room: what needs you, then the plans (${PLAN} §6.3, Flow F1)`,
    draw: (s) => {
      s.header('Control room')
      home(s, TOP, { pause: true })
    },
    omits: { tabBar: ABOVE_TABS, primary: 'each "Needs you" row carries its own primary action (§6.3); the screen has no main action. "Pause…" is secondary.' },
    notes: ['"Needs you": the urgent item, then Ana\'s waiting item with the least slack, each with its primary action (§6.5), signed in the app (step 7.23). "See all 5", beside the title, opens 06; the team line opens the board.', 'Plan rows from §6.0; read every 15 s while open. Row buttons drawn from the theme tokens. "Pause…" opens 05.'],
  },
  {
    file: '03-plan.svg',
    title: `A plan: tiers and agents (${PLAN} §6.3, Flow F2)`,
    draw: (s) => {
      s.header('Example plan')
      let y = s.layerRow('P0', TOP, { muted: '5 of 5 steps' })
      y = s.label('Deadline 20 Mar 2030 · Built', y - 6) + 10
      y = s.layerRow('P1', y, { muted: '5 of 9 steps' })
      y = s.label('Deadline 15 Apr 2030 · On track', y - 6) + 10
      y = s.layerRow('P2', y, { muted: '0 of 7 steps' })
      y = s.label('No deadline', y - 6) + 22
      y = section(s, 'Agents', y) + 4
      for (const a of ["agent-3 · Ana's machine 1 · 7.6 · Waiting for a person", "agent-5 · Ana's machine 1 · 7.8 · Applying fixes", "agent-9 · Ana's machine 2 · 7.18 · Paused by Ben"]) {
        const top = y
        y = s.text(a, y + 8, { width: CONTENT_W - 24, lineHeight: 24 }) + 10
        chevron(s, (top + y) / 2)
        rule(s, y)
        y += 2
      }
    },
    omits: { tabBar: ABOVE_TABS, primary: 'rows open the agent sheet (§6.3); the screen has no main action.' },
    notes: ['Each tier: "<merged> of <total> steps", then "Deadline <date>" or "No deadline" and the chip as text; a built tier\'s chip is "Built".', 'Agent rows: "<agent> · <developer>\'s <machine label> · <step id> · <phase in words>", or "Paused by <person>". Tapping one opens 04.'],
  },
  {
    file: '04-agent-sheet.svg',
    title: `Agent sheet: a paused, invited agent, for a maintainer (${PLAN} §6.3, Flows E5, F3)`,
    draw: (s) => {
      s.header('Example plan')
      s.bottomSheet((sheet, y) => {
        let yy = sheet.heading('agent-9', y)
        yy = sheet.body('7.18 People room', yy + 6)
        yy = sheet.body('Claimed by agent-9 (Ana)', yy)
        yy = sheet.body('Paused by Ben 09:12', yy)
        yy = sheet.body("Ana's machine 2", yy)
        yy = sheet.body('Last push 40 min ago', yy)
        yy = sheet.label('May: steps 7.18–7.20 · No merging · Until 2 Apr 2030', yy + 4) + 16
        yy = sheet.primaryButton('Resume', yy) + 12
        yy = sheet.secondaryButton('Stop', yy) + 10
        yy = sheet.secondaryButton('Reassign', yy) + 20
        sheet.parts.push(`<line x1="${CONTENT_X}" y1="${yy}" x2="${RIGHT}" y2="${yy}" stroke="${SOFT}" stroke-width="1"/>`)
        yy += 20
        sheet.parts.push(
          `<rect x="${CONTENT_X + 1}" y="${yy + 1}" width="${CONTENT_W - 2}" height="58" rx="10" fill="none" stroke="${ERROR}" stroke-width="2"/>`,
          `<text x="${CONTENT_X + CONTENT_W / 2}" y="${yy + 35}" font-size="18" font-weight="600" fill="${ERROR}" text-anchor="middle">Revoke</text>`,
        )
        return yy + 60
      })
    },
    omits: { tabBar: ABOVE_TABS },
    notes: ['Over 03. Paused, so the primary reads "Resume". The "May: …" line and "Revoke" show only for an agent invited with a VDC; "Revoke" only for a maintainer, apart from the others and drawn as destructive in the error colour (the kit has no destructive button).', 'A developer\'s "Reassign" gets "Not allowed: only a maintainer can reassign a step" (F3d).'],
  },
  {
    file: '05-pause-all.svg',
    title: `Pause: choose which agents (${PLAN} §6.3, Flow F3a)`,
    draw: (s) => {
      s.header('Control room')
      s.bottomSheet((sheet, y) => {
        let yy = sheet.heading('Pause agents', y) + 8
        yy = radio(sheet, 'My agents (2)', yy, true) + 10
        yy = radio(sheet, 'This plan (2)', yy, false) + 10
        yy = radio(sheet, "Everyone's (3)", yy, false) + 14
        yy = sheet.body('Each finishes its current change, pushes it and waits.', yy) + 20
        yy = sheet.primaryButton('Pause', yy) + 12
        return sheet.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE_TABS },
    notes: ['Over 02, opened by "Pause…". The same scoped sheet as the board\'s (web 08). Radio rows drawn from the theme tokens.', '"Pause" signs one pause request with the chosen target through the person\'s VTA; "Cancel" sends nothing. Not approved in time: "Expired: the request took too long to arrive. Try again."'],
  },
  {
    file: '06-needs-you.svg',
    title: `Needs you: urgent, at risk, waiting (${PLAN} §6.3, §6.5, Flow F4)`,
    draw: (s) => {
      s.header('Needs you')
      let y = section(s, 'Urgent', TOP) + 1
      y = needsRow(s, Q76, 'Example plan · 25 min', 'Accept assumption', y, true, 5)
      y = section(s, 'At risk', y) + 1
      y = needsRow(s, 'P0 of Another example plan is at risk: forecast 3 Apr, deadline 5 Apr, likely by 10 Apr.', 'Another example plan · 1 h 40 min', 'Why at risk', y, true, 5)
      y = section(s, 'Waiting for you', y) + 1
      y = needsRow(s, PR57, 'Another example plan · 50 min', 'Read on GitHub', y, false, 5)
      y = needsRow(s, '4 decisions to accept or reject.', 'Example plan · 3 h', 'Review decisions', y, false, 5)
      y = needsRow(s, 'Review packet for board is ready.', 'Example plan · 20 min', 'Approve packet', y, false, 5)
      team(s, y - 9)
    },
    omits: { tabBar: ABOVE_TABS, primary: 'each row carries its own primary action (§6.3); the screen has no main action.' },
    notes: ['Section titles are text, never colour alone. Own and unowned items, each with subject, plan, age, chevron and its primary action (§6.5) signed in the app. "Read on GitHub" on PR #57: a security read is done on GitHub. "Review decisions" opens the batch (12), never accepting from the row. "Why at risk" opens the board.', '"Team: 1 item owned by others" (agent-7\'s stop, Ben\'s) is one line, last; it opens the board.'],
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
    notes: ['Maintainers only. Shown after the code is scanned or pasted; the camera is not drawn.', 'Pickers, tick boxes and the switch are drawn from the theme tokens (the kit has none). The merge switch is off, with its off line; on, the line reads "On: it may merge its PRs into feat/<plan> once the merge gate passes." "Until" defaults to the tier\'s deadline, at most 7 days ahead.', '"Continue" shows "Waiting for the approval request…" until the VTA\'s consent request arrives, then 08; after 60 s, "The approval request didn\'t arrive." with "Try again" and "Cancel" (§6.3, step 7.24).'],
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
    file: '10-cant-reach.svg',
    title: `Control room: can't reach the service (${PLAN} §6.3, Flow F1e)`,
    draw: (s) => {
      s.header('Control room')
      const pad = 12
      const titleEnd = s.text("Can't reach the control room. Last status 09:31.", TOP + pad, { x: CONTENT_X + pad, width: CONTENT_W - 2 * pad, bold: true, color: tok('notice.error.text') as string, lineHeight: 24 })
      const by = titleEnd + 10
      const h = by + 44 + pad - TOP
      s.parts.splice(
        s.parts.length - 1,
        0,
        `<rect x="${CONTENT_X}" y="${TOP}" width="${CONTENT_W}" height="${h}" rx="${tok('infobox.radius')}" fill="${tok('notice.error.fill')}" stroke="${tok('notice.error.border')}" stroke-width="${tok('infobox.border')}"/>`,
      )
      const w = Math.ceil(textWidth('Try again', 16, true) + 32)
      s.parts.push(
        `<rect x="${CONTENT_X + pad}" y="${by}" width="${w}" height="44" rx="10" fill="none" stroke="${tok('notice.error.text')}" stroke-width="2"/>`,
        `<text x="${CONTENT_X + pad + w / 2}" y="${by + 27.5}" font-size="16" font-weight="600" fill="${tok('notice.error.text')}" text-anchor="middle">Try again</text>`,
      )
      home(s, TOP + h + 20, { maxY: 770 })
    },
    omits: { tabBar: ABOVE_TABS, primary: '"Try again" sits in the banner (§6.3), drawn there from the notice tokens; the cached rows keep their own actions.' },
    notes: ['The banner sits above the last status the screen had (02), which stays readable and scrolls. "Try again" retries; while the service is away a row\'s action cannot be sent.'],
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

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const out = writeMockups(path.dirname(fileURLToPath(import.meta.url)), MOCKUPS)
  console.log(`${out.length} mockup(s) written`)
}
