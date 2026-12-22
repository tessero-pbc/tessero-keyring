// New board and Keyring frames for agent-control-room-plan.md, second set (flows B, C, D, E, G and I), drawn by UI-UX
// on 2026-12-22 and taken in with Alberto's decisions of that day (2026-12-22-al.md). Board frames use web-mockups.ts's
// own helpers; Keyring frames use the mockup kit. Nothing here writes a file: web-mockups.ts and ../mockups/mockups.ts
// import WEB and KEYRING and write them under the names in collab-screens.ts.
import {
  A3, A5, A7, A9, BAR, BECOMES, C, Canvas, DECISIONS, DH, DW, FENCE, M, MH, MONO, MW, OVERNIGHT, PACKET, PR57, PW, PX, Q76, Q76_CARD,
  RIGHT, RISK, RISK_CARD, SINCE, SINCE_TITLE, TOP, alertCard, desktopChrome, desktopNotifications, desktopNow, desktopPlan, desktopReviewSession, esc, listRow,
  monoLines, option, pageTitle, phoneBottom, phoneNowBody, phoneSheet, phoneTop, sectionHead, sheet, subHead, tone, tw, wrap,
  type Agent, type AlertCard, type Tone,
} from './web-mockups.ts'
import { CONTENT_W, CONTENT_X, HEADER_BOTTOM, render, textWidth, type Mockup, type Screen } from '../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../scripts/plans/mockup-kit/tokens.ts'

const out: [string, () => string][] = []
const put = (file: string, svg: string): void => { out.push([file, () => svg]) }
const T = (frame: string, what: string): string => `PROPOSED drawing · ${frame}: ${what} (control room §6.1; the plan's words)`
const D = (desc: string): string => `PROPOSED, not one of the plan's pictures. ${desc} Invented example data (§6.0).`

const desk = (file: string, frame: string, what: string, desc: string, draw: (c: Canvas) => void): void => {
  const c = new Canvas(file)
  draw(c)
  put(file, c.svg(DW, DH, T(frame, what), D(desc)))
}
const phone = (file: string, frame: string, what: string, desc: string, draw: (c: Canvas) => void): void => {
  const c = new Canvas(file)
  draw(c)
  put(file, c.svg(MW, MH, T(frame, what), D(desc)))
}
/** One of the plan's own web screens with a new state drawn over it (a toast, a banner), retitled as PROPOSED. */
const overlay = (file: string, base: string, frame: string, what: string, desc: string, draw: (c: Canvas) => void): void => {
  const c = new Canvas(file)
  draw(c)
  const svg = base
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(T(frame, what))}</title>`)
    .replace(/<desc>[\s\S]*?<\/desc>/, `<desc>${esc(D(desc))}</desc>`)
    .replace('</svg>', `${c.parts.map((p) => `  ${p}`).join('\n')}\n</svg>`)
  put(file, svg)
}

// ---------------------------------------------------------------- shared pieces
const LIGHT = '#B9C7F5'
/** A 6 s toast (§6.2 "After a request"), dark, bottom centre; `action` on its right. */
const toastAt = (c: Canvas, text: string, x: number, y: number, w: number, action?: string, size = 14): void => {
  c.rect(x, y + 2, w, 48, { r: 10, fill: '#000000', opacity: 0.12 })
  c.rect(x, y, w, 48, { r: 10, fill: C.ink })
  c.fit(text, x + 20, y + 30, w - 40 - (action ? tw(action, size, 650) + 16 : 0), { size, weight: 600, fill: '#FFFFFF' })
  if (action) c.text(action, x + w - 20, y + 30, { size, weight: 650, fill: LIGHT, anchor: 'end' })
}
const toastD = (c: Canvas, text: string, action?: string, at?: { x: number; y?: number }): void => {
  const w = Math.ceil(tw(text, 14, 600) + (action ? tw(action, 14, 650) + 16 : 0) + 48)
  toastAt(c, text, at?.x ?? PX + (PW - w) / 2, at?.y ?? DH - 88, w, action)
}
const toastP = (c: Canvas, text: string, action?: string): void => toastAt(c, text, M, BAR - 64, MW - 2 * M, action, 13)

/** A message kept until dismissed (refused, expired), red, with its close mark. Returns its bottom. */
const kept = (c: Canvas, text: string, x: number, y: number, w: number, size = 14): number => {
  const lh = Math.round(size * 1.4)
  const n = wrap(text, w - 64, size, 600).length
  const h = 26 + n * lh
  c.rect(x, y, w, h, { r: 10, fill: C.redSoft, stroke: '#F1C5C0' })
  c.text(text, x + 18, y + 13 + size, { size, weight: 600, fill: C.red, max: w - 64, lh })
  c.close(x + w - 24, y + h / 2)
  return y + h
}

/** A dashed annotation box (not part of the screen): another moment of the same frame. Returns its bottom. */
const inset = (c: Canvas, x: number, y: number, w: number, h: number, label: string): void => {
  c.rect(x, y, w, h, { r: 10, fill: C.surface, stroke: C.faint, dash: '5 4' })
  c.text(label, x + 14, y + 20, { size: 11, weight: 600, fill: C.faint })
}

/** The top bar chip of a pause under way, on a phone: under the title bar (its place on a phone is PROPOSED). */
const phoneChip = (c: Canvas, text: string, y: number): number => {
  const lines = wrap(text, MW - 2 * M - 44, 12, 600).length
  const h = 18 + lines * 16
  c.rect(M, y, MW - 2 * M, h, { r: 12, fill: C.amberSoft })
  c.add(`<ellipse cx="${M + 15}" cy="${y + 17}" rx="3.5" ry="3.5" fill="${C.amber}"/>`)
  c.text(text, M + 26, y + 21, { size: 12, weight: 600, fill: C.amber, max: MW - 2 * M - 44, lh: 16 })
  return y + h
}

/** An agent card as §6.2's, with wrapped note lines in place of the one-line extra, and chosen buttons. */
interface Ag extends Agent { notes?: [string, string][]; btns?: string[]; off?: string[]; rule?: string }
const card = (c: Canvas, a: Ag, x: number, y: number, w: number): number => {
  const notes = (a.notes ?? []).map(([t, col]) => ({ lines: wrap(t, w - 32, 12, 600), t, col }))
  const detailLines = a.detail ? monoLines(a.detail, w - 32, 11) : []
  const vdcLines = a.vdc ? wrap(a.vdc, w - 32, 12, 600) : []
  const btns = a.btns ?? []
  const phaseLines = wrap(a.phase, w - 50, 13, 600)
  const h = 26 + 22 + 24 + (phaseLines.length - 1) * 18 + (detailLines.length ? 20 + (detailLines.length - 1) * 15 : 0) + notes.reduce((s, n) => s + 4 + n.lines.length * 17, 0) + 20 + vdcLines.length * 17 + (btns.length ? 48 : 0) + (a.rule ? 26 : 0) + 14
  c.card(x, y, w, h)
  c.fit(`${a.name} · ${a.where}`, x + 16, y + 26, w - 32, { size: 14, weight: 650 })
  c.fit(a.step, x + 16, y + 48, w - 32, { size: 13 })
  c.dot(x + 21, y + 67, a.dot)
  let yy = c.text(a.phase, x + 34, y + 72, { size: 13, weight: 600, max: w - 50, lh: 18 })
  for (const l of detailLines) { yy += l === detailLines[0] ? 20 : 15; c.text(l, x + 16, yy, { size: 11, fill: C.muted, family: MONO }) }
  for (const n of notes) { yy += 21; yy = c.text(n.t, x + 16, yy, { size: 12, weight: 600, fill: n.col, max: w - 32, lh: 17 }) }
  yy += 20
  c.text(a.push, x + 16, yy, { size: 12, fill: C.muted })
  if (a.vdc) { yy += 17; yy = c.text(a.vdc, x + 16, yy, { size: 12, fill: C.agent, weight: 600, max: w - 32, lh: 17 }) }
  let bx = x + 16
  btns.forEach((b, i) => { bx = c.button(b, bx, yy + 14, { kind: i === 0 && b === 'Resume' ? 'primary' : 'secondary', disabled: a.off?.includes(b) }) + 8 })
  if (a.rule) c.text(a.rule, x + 16, yy + 14 + 36 + 26, { size: 12, weight: 600, fill: C.muted })
  return y + h
}
const BTN = ['Pause', 'Stop', 'Reassign']
const BTN9 = ['Resume', 'Stop', 'Reassign']

interface RunnerRow { name: string; state: string; t: Tone; count: string; use: string; hand?: string }
const RUNNERS: RunnerRow[] = [
  { name: "Ana's machine 1", state: 'Up', t: 'green', count: '2 of 2 agents', use: '5-hour window 35% · week 22%' },
  { name: "Ana's machine 2", state: 'Up', t: 'green', count: '1 of 2 agents', use: '5-hour window 35% · week 22%' },
  { name: "Ben's machine 1", state: 'Up', t: 'green', count: '1 of 2 agents', use: '5-hour window 92% · week 40%' },
]
/** The Agents page (web 18's layout): cards grouped by runner, then optionally the Runners rows. */
const agentsPage = (c: Canvas, groups: [string, Ag[]][], o: { toggle: 'Mine' | 'All'; runners?: RunnerRow[]; capacity?: string; cols?: number }): number => {
  pageTitle(c, 'Agents')
  c.toggle(PX + tw('Agents', 24, 650) + 20, TOP + 22, o.toggle)
  const n = groups.reduce((s, [, a]) => s + a.length, 0)
  const cols = o.cols ?? Math.max(n, 3)
  const cw = (PW - (cols - 1) * 16) / cols
  let i = 0
  let bottom = 0
  for (const [runner, agents] of groups) {
    c.text(runner, PX + i * (cw + 16), TOP + 84, { size: 13, weight: 650, fill: C.muted })
    for (const a of agents) { bottom = Math.max(bottom, card(c, a, PX + i * (cw + 16), TOP + 96, cw)); i++ }
  }
  if (!o.runners) return bottom
  let y = bottom + 50
  c.text('Runners', PX, y, { size: 20, weight: 650 })
  if (o.capacity) c.fit(o.capacity, PX + 110, y, PW - 110, { size: 14, fill: C.muted, weight: 600 })
  y += 16
  c.card(PX, y, PW, o.runners.length * 52)
  o.runners.forEach((r, k) => {
    const ry = y + k * 52
    if (k) c.line(PX + 16, ry, PX + PW - 16, ry)
    c.text(r.name, PX + 20, ry + 32, { size: 14, weight: 650 })
    c.chip(r.state, PX + 200, ry + 14, r.t)
    c.text(r.count, PX + 420, ry + 32, { size: 14 })
    c.text(r.use, PX + 550, ry + 32, { size: 14, fill: r.use.includes('92') ? C.amber : C.muted, weight: r.use.includes('92') ? 600 : 400 })
    if (r.hand) c.text(r.hand, PX + PW - 20, ry + 32, { size: 14, fill: C.ink, anchor: 'end' })
  })
  return y + o.runners.length * 52
}

/** The Since you last looked strip, with extra rows under its two lines. Returns its bottom. */
const since = (c: Canvas, x: number, y: number, w: number, o: { title?: string; lines?: [string, string][]; rows?: ((cv: Canvas, yy: number) => number)[] } = {}): number => {
  const lines = o.lines ?? [[SINCE, C.ink], [OVERNIGHT, C.muted]]
  const parts: string[] = []
  const inner = new Canvas('inner')
  let yy = y + 27
  inner.chevron(x + 22, y + 22, 'down', C.accent)
  inner.text(o.title ?? SINCE_TITLE, x + 36, yy, { size: 14, weight: 650, fill: C.accent })
  for (const [t, col] of lines) { yy += 22; inner.fit(t, x + 20, yy, w - 40, { size: 13, fill: col }) }
  for (const r of o.rows ?? []) {
    yy += 16
    inner.line(x + 16, yy, x + w - 16, yy, '#D5DDF8')
    yy = r(inner, yy)
  }
  const h = yy - y + 16
  const frame = new Canvas('frame')
  frame.card(x, y, w, h, { fill: C.accentSoft, stroke: '#D5DDF8' })
  parts.push(...frame.parts, ...inner.parts)
  c.add(...parts)
  return y + h
}

/** A notice row inside the strip: its subject, why line and buttons (§6.5 `notice` rows; the layout is PROPOSED). */
const noticeRow = (x: number, w: number, subject: string, why: string | undefined, buttons: [string, 'primary' | 'secondary' | 'quiet'][]) => (c: Canvas, yy: number): number => {
  c.text('Notice', x + 20, yy + 22, { size: 11, weight: 650, fill: C.muted })
  c.fit(subject, x + 20, yy + 42, w - 300, { size: 14, weight: 600 })
  if (why) c.fit(why, x + 20, yy + 62, w - 300, { size: 13, fill: C.muted })
  let bx = x + w - 20 - buttons.reduce((s, [b]) => s + c.btnW(b) + 8, -8)
  for (const [b, k] of buttons) bx = c.button(b, bx, yy + 26, { kind: k }) + 8
  return yy + (why ? 70 : 52)
}

const dimmed = (c: Canvas, title: string): void => {
  pageTitle(c, title)
  ;[0, 1, 2].forEach((i) => c.card(PX + i * ((PW - 32) / 3 + 16), TOP + 70, (PW - 32) / 3, 118))
  c.card(PX, TOP + 204, 640, DH - TOP - 228)
  c.card(PX + 664, TOP + 204, PW - 664, DH - TOP - 228)
  c.scrim(DW, DH)
}

// ---------------------------------------------------------------- review queue, parameterised (web 05's layout)
interface QI { group: string; subject: string; facts: string; slack: string; read: string; cost?: string; diff?: boolean; becomes?: string; red?: string; tick?: boolean; result?: [string, Tone] }
const Q_PR57: QI = { group: 'Security reads', subject: PR57, facts: 'Another example plan · controls · P0 · 50 min · +212 −40 in 6 files', diff: true, slack: 'Slack 2 working days', cost: 'Costs P0 ~1.5 days per day waiting', read: '~10 min', becomes: BECOMES }
const Q_DEC: QI = { group: 'Decision batches', subject: DECISIONS, facts: 'Example plan · P1 · 3 h', slack: 'Slack 5 working days', read: '~10 min' }
const Q_PKT: QI = { group: 'Review packets', subject: PACKET, facts: 'Example plan · board · P1 · 20 min', slack: 'Slack 5 working days', read: '~20 min' }
const Q_DRAFT: QI = { group: 'Drafts to approve', subject: 'Upstream check draft ready for Third example plan.', facts: 'Third example plan · 1 day', slack: 'No deadline', read: '~5 min' }
type TakeIn = 'ready' | 'taking' | 'done' | 'none'
const queuePage = (c: Canvas, items: QI[], o: { takeIn?: TakeIn; top?: (y: number) => void; start?: boolean } = {}): void => {
  desktopChrome(c, 'Review queue')
  pageTitle(c, 'Review queue')
  if (o.start ?? true) {
    const bx = c.button('Start reviewing (4, ~45 min)', PX, TOP + 70, { kind: 'primary', h: 36, size: 14 }) + 10
    const bx2 = c.button('Clear what blocks P0', bx, TOP + 70, { h: 36, size: 14 }) + 10
    o.top?.(bx2)
  }
  const lw = 720
  let y = TOP + 140
  let last = ''
  for (const q of items) {
    if (q.group !== last) { c.text(q.group, PX, y, { size: 14, weight: 650 }); y += 10 } else y -= 16
    last = q.group
    const tx = PX + 20 + (q.tick !== undefined ? 30 : 0)
    const redLines = q.red ? wrap(q.red, lw - 40, 12, 600).length : 0
    const h = 74 + (q.becomes ? 32 : 0) + (q.red ? (q.cost ? 30 : 14) + redLines * 17 : 0)
    c.card(PX, y, lw, h, q.red ? { left: C.red } : {})
    if (q.tick !== undefined) c.checkbox(PX + 18, y + 16, q.tick)
    c.fit(q.subject, tx, y + 28, lw - 260 - (tx - PX - 20), { size: 14, weight: 600 })
    c.text(q.facts, tx, y + 50, { size: 12, fill: C.muted })
    if (q.result) c.chip(q.result[0], PX + lw - 20 - c.chipW(q.result[0]), y + 12, q.result[1])
    else {
      c.text(q.slack, PX + lw - 20, y + 28, { size: 12, weight: 600, anchor: 'end', fill: q.red ? C.red : C.ink })
      c.text(q.read, PX + lw - 20, y + 50, { size: 12, fill: C.muted, anchor: 'end' })
    }
    if (q.cost) c.text(q.cost, tx, y + 72, { size: 12, fill: C.ink })
    if (q.diff) c.text('View diff', PX + lw - 20, y + 72, { size: 12, weight: 600, fill: C.accent, anchor: 'end' })
    if (q.becomes) c.text(q.becomes, tx, y + 90, { size: 12, weight: 600, fill: C.amber })
    if (q.red) c.text(q.red, PX + 20, y + 74 + (q.cost ? 22 : 8), { size: 12, weight: 600, fill: C.red, max: lw - 40, lh: 17 })
    y += h + 26
  }
  const mode = o.takeIn ?? 'ready'
  if (mode === 'none') return
  const tx = PX + lw + 32
  const tW = RIGHT - tx
  c.text('Take in', tx, TOP + 150, { size: 14, weight: 650 })
  let ty = TOP + 160
  const TR = 84
  c.card(tx, ty, tW, 2 * TR + 72)
  ;['7.10 Pause and stop', '7.11 Verifiers'].forEach((node, i) => {
    const ry = ty + 8 + i * TR
    if (i) c.line(tx + 16, ry, tx + tW - 16, ry)
    if (mode !== 'done') c.checkbox(tx + 18, ry + 16, true)
    const nx = mode === 'done' ? tx + 20 : tx + 48
    c.fit(`Example plan · ${node}`, nx, ry + 29, tW - 140, { size: 14, weight: 650 })
    if (mode === 'done' && i === 0) c.text('PR #<n> open', tx + tW - 20, ry + 29, { size: 13, weight: 600, fill: C.accent, anchor: 'end' })
    else c.text('View diff', tx + tW - 20, ry + 29, { size: 13, weight: 600, fill: C.accent, anchor: 'end' })
    c.fit('+120 −8 in 3 files · 2 commits · Checks passed', nx, ry + 50, tW - 68, { size: 12, fill: C.ink })
    if (mode === 'done' && i === 1) c.text('Changed after you approved it', nx, ry + 70, { size: 12, weight: 600, fill: C.red })
    else c.text('Pushed 2 h ago', nx, ry + 70, { size: 12, fill: C.muted })
  })
  ty += 8 + 2 * TR + 12
  if (mode === 'ready') {
    c.button('Take in 2', tx + 16, ty, { kind: 'primary', h: 36, size: 14 })
    c.text('2 cloud branches ready to take in.', tx + 16 + c.btnW('Take in 2', 14) + 16, ty + 23, { size: 13, fill: C.muted })
  } else if (mode === 'taking') {
    c.button('Take in 2', tx + 16, ty, { kind: 'primary', h: 36, size: 14, disabled: true })
    c.text('Taking in 2 branches…', tx + 16 + c.btnW('Take in 2', 14) + 16, ty + 23, { size: 13, weight: 600, fill: C.ink })
  } else c.text('Taken in: 1. Skipped: 1.', tx + 16, ty + 23, { size: 14, weight: 650, fill: C.ink })
}

// ---------------------------------------------------------------- people room (web 06's layout)
const peopleRoom = (c: Canvas, mode: 'answered' | 'empty'): void => {
  desktopChrome(c, 'People room')
  pageTitle(c, 'People room')
  c.text('Example plan · people', PX + tw('People room', 24, 650) + 16, TOP + 44, { size: 15, fill: C.muted })
  const mw = 860
  let y = TOP + 80
  if (mode === 'empty') {
    c.text('No messages yet.', PX + mw / 2, DH / 2 - 20, { size: 15, fill: C.muted, anchor: 'middle' })
  } else {
    const msg = (who: string, kind: 'person' | 'agent' | 'service', when: string, text: string, tag?: string): void => {
      c.avatar(PX + 16, y + 16, who, kind)
      c.text(who, PX + 44, y + 12, { size: 13, weight: 650, fill: kind === 'agent' ? C.agent : C.ink })
      let hx = PX + 44 + tw(who, 13, 650) + 10
      if (tag) hx = c.chip(tag, hx, y - 1, kind === 'agent' ? 'accent' : 'grey', 11) + 8
      if (when) c.text(when, hx, y + 12, { size: 12, fill: C.faint })
      const end = text ? c.text(text, PX + 44, y + 36, { size: 14, max: mw - 60 }) : y + 12
      y = end + 30
    }
    msg('Control room', 'service', '', 'P0 built: 12 PRs merged, 9 working days, 2 working days early against its deadline', 'system')
    msg('Control room', 'service', '25 Mar 2030', 'Ana moved P1 of Example plan from 1 Apr 2030 to 15 Apr 2030: waiting on the room host', 'system')
    msg("agent-3 · Ana's machine 1", 'agent', '09:15', '', 'agent')
    y -= 18
    const h = 196
    c.card(PX + 44, y, mw - 44, h, { left: C.agent })
    c.text('agent-3 asks Ana:', PX + 66, y + 30, { size: 14, weight: 650 })
    const wl = 'Answered by Ana: Accept assumption'
    c.chip(wl, PX + mw - 20 - c.chipW(wl), y + 13, 'green')
    c.text('Keep the old endpoint?', PX + 66, y + 56, { size: 14 })
    c.text('Recommendation: keep it for now and remove it in P2', PX + 66, y + 82, { size: 14, fill: C.muted })
    c.line(PX + 66, y + 108, PX + mw - 20, y + 108)
    c.avatar(PX + 80, y + 140, 'Ben', 'person', 13)
    c.text('Ben (not asked)', PX + 102, y + 134, { size: 13, weight: 650 })
    c.text('Use the stand-in for now', PX + 102, y + 158, { size: 14 })
  }
  const cy = DH - 76
  c.rect(PX, cy, mw, 48, { r: 10, fill: C.surface, stroke: '#C9CED6' })
  c.text('Write a note…', PX + 16, cy + 30, { size: 14, fill: C.faint })
  c.button('Send', PX + mw - 16 - c.btnW('Send'), cy + 8, { kind: 'primary' })
}

// ---------------------------------------------------------------- Ben's Now on a phone (developer view)
const FENCE_CARD: AlertCard = { subject: FENCE.subject, why: 'Stop and hold keeps the step from another agent.', buttons: [['Stop agent…', 'primary'], ['Pause agent', 'secondary']], owner: FENCE.owner, meta: 'Another example plan · P0', tone: 'red' }
const benNow = (c: Canvas, y: number): number => {
  const w = MW - 2 * M
  sectionHead(c, 'Urgent', M, y + 18, 'red')
  y += 46
  subHead(c, 'Yours', M, y)
  y = alertCard(c, FENCE_CARD, M, y + 8, w, { size: 15, btnH: 44, stack: true }) + 16
  subHead(c, 'Team (owned by others)', M, y)
  const lines = wrap(Q76.subject, w - 36, 13, 600).length
  const h = 40 + lines * 18
  c.card(M, y + 8, w, h, { left: C.red })
  const e = c.text(Q76.subject, M + 20, y + 32, { size: 13, weight: 600, max: w - 36, lh: 18 })
  c.text(Q76.owner, M + 20, e + 22, { size: 12, weight: 600, fill: C.green })
  y += 8 + h + 30
  sectionHead(c, 'Waiting for you', M, y, 'accent')
  c.text('Nothing is waiting for you.', M, y + 30, { size: 14, fill: C.muted })
  return y + 30
}

// ================================================================ the web frames
const pauseScopesNote = 'After "Pause" on "My agents" (web 08).'

// US-11 B2r
overlay('wy-01-b2r-received.svg', (() => { const c = new Canvas('x'); phoneTop(c, 'Now'); phoneNowBody(c); phoneBottom(c, 'Now'); return c.svg(MW, MH, '', '') })(),
  'B2r', 'the toast "Received" after a pause', `${pauseScopesNote} The passkey prompt (B2) is the device's own and not drawn; once the request is in the room the toast "Received" shows within 1 s. That the sheet closes on confirming is PROPOSED.`,
  (c) => toastP(c, 'Received'))

// US-11 B3
phone('wy-02-b3-pausing.svg', 'B3', 'pausing, the top bar chip and the cards', `${pauseScopesNote} The chip "Pausing: 1 of 2 paused · agent-5 is finishing its current change" under the title bar; agent-3 "Paused" at once (it was waiting for a person), agent-5 "Pausing: finishing its current change", agent-9 "Paused by Ben 09:12". A dashed inset, an annotation and not the screen, shows the chip while a runner has not answered.`, (c) => {
  phoneTop(c, 'Now')
  let y = phoneChip(c, 'Pausing: 1 of 2 paused · agent-5 is finishing its current change', 108) + 18
  sectionHead(c, 'Agents', M, y + 18, 'grey')
  c.toggle(MW - M - 112, y, 'Mine')
  y += 36
  const w = MW - 2 * M
  y = card(c, { ...A3, phase: 'Paused', dot: 'paused' }, M, y, w) + 10
  y = card(c, { ...A5, phase: 'Pausing: finishing its current change', detail: undefined, extra: undefined }, M, y, w) + 10
  y = card(c, { ...A9, vdc: undefined }, M, y, w) + 16
  inset(c, M, y, w, 88, 'Annotation: the chip while a runner has not answered')
  phoneChip(c, "Pausing: 0 of 2 paused · Ana's machine 1 hasn't answered", y + 30)
  phoneBottom(c, 'Now')
})

// US-11 gap: the chip's list per runner
phone('wy-03-gap-b3-chip-list.svg', 'B3 (gap)', 'the list per runner the pause chip opens', 'Tapping the chip "opens the list per runner" (§6.2), which the plan never shows. PROPOSED: a sheet titled with the chip\'s count, one group per runner of the pause\'s scope, each agent with its card state words (§6.2 "Agent card").', (c) => {
  phoneTop(c, 'Now')
  phoneNowBody(c)
  phoneBottom(c, 'Now')
  phoneSheet(c, 330, (t) => {
    let y = t + 50
    c.text('Pausing: 1 of 2 paused', M, y, { size: 20, weight: 700 })
    y += 34
    c.text("Ana's machine 1", M, y, { size: 13, weight: 650, fill: C.muted })
    y += 12
    const w = MW - 2 * M
    c.card(M, y, w, 112)
    c.dot(M + 22, y + 28, 'paused')
    c.text('agent-3', M + 38, y + 33, { size: 15, weight: 650 })
    c.text('Paused', M + w - 18, y + 33, { size: 14, weight: 600, fill: C.muted, anchor: 'end' })
    c.line(M + 16, y + 56, M + w - 16, y + 56)
    c.dot(M + 22, y + 84, 'fixing')
    c.text('agent-5', M + 38, y + 79, { size: 15, weight: 650 })
    c.text('Pausing: finishing its current change', M + 38, y + 99, { size: 13, weight: 600, fill: C.amber })
    y += 132
    c.button('Close', M, y, { h: 44, size: 15, w })
  })
})

// US-11 gap: the paused-by-other notice
desk('wy-04-gap-b3-paused-by-other.svg', 'B3 (gap)', 'the `paused-by-other` notice in "Since you last looked"', 'A person whose agents someone else paused is told by a `notice`, which goes to "Since you last looked" (§3.14), but the strip shows counts only. PROPOSED: each notice as a row under the counts, with its §6.5 subject, why line and actions ("Resume", "Open"). Ana is told that Ben paused agent-9 at 09:12 (§6.0); Ben, a developer, may pause "Everyone\'s" (§3.5).', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  const y = since(c, PX, TOP + 64, PW, { rows: [noticeRow(PX, PW, 'Ben paused 1 of your agents.', "At 09:12, scope Everyone's.", [['Resume', 'primary'], ['Open', 'quiet']])] }) + 24
  sectionHead(c, 'Urgent', PX, y + 4, 'red')
  subHead(c, 'Yours', PX, y + 30)
  alertCard(c, Q76_CARD(), PX, y + 38, 640)
})

// US-12 B4u
phone('wy-05-b4u-stopped-undo.svg', 'B4u', 'the toast "Stopped agent-7." with "Undo: resume"', 'After "Stop and hold the step" on agent-7 (web 09) with no reason typed: the toast "Stopped agent-7." with "Undo: resume" for 10 s; the card "Stopped" (after "Stopping…"), and the held step. "Held by Ana" with no reason after it is PROPOSED: the plan writes only "Held by <person>: <reason>", and the reason is optional.', (c) => {
  phoneTop(c, 'Agents')
  const w = MW - 2 * M
  c.toggle(MW - M - 112, 110, 'All')
  let y = 160
  c.text("Ben's machine 1", M, y, { size: 13, weight: 650, fill: C.muted })
  y = card(c, { ...A7, phase: 'Stopped', dot: 'paused', notes: [['7.3 Sign-in: Held by Ana', C.red]] }, M, y + 10, w) + 22
  c.text("Ana's machine 1", M, y, { size: 13, weight: 650, fill: C.muted })
  y = card(c, A3, M, y + 10, w) + 18
  inset(c, M, y, w, 168, 'Annotation: while stopping; or freed instead')
  card(c, { ...A7, phase: 'Stopping…', dot: 'paused', notes: [['Or, freed: 7.3 Sign-in: Free', C.muted]] }, M + 10, y + 30, w - 20)
  phoneBottom(c, 'Agents')
  toastP(c, 'Stopped agent-7.', 'Undo: resume')
})

/** The runners with PROPOSED "Accepts handoffs" values (§6.0 gives none), the same as wy-19's. */
const HAND: RunnerRow[] = [
  { ...RUNNERS[0], hand: 'Accepts handoffs: critical path only' },
  { ...RUNNERS[1], hand: 'Accepts handoffs: yes' },
  { ...RUNNERS[2], hand: 'Accepts handoffs: no' },
]

// US-13 B5 after
desk('wy-06-b5-reassigned.svg', 'B5', 'after "Reassign": the toast and the old agent handing off', 'After "Reassign" of 7.8 to "Any free agent" (web 17): the toast "Reassigned to <agent>"; agent-5, the old holder, "Pausing: finishing its current change" before it hands off, then it ends and frees its slot. Decided (D25 5): the runner with the most free slots that accepts handoffs takes the step, here Ana\'s machine 2 (1 free slot, accepts handoffs; Ben\'s machine 1 has 1 free slot but does not). Each runner\'s "Accepts handoffs" value is PROPOSED (§6.0 gives none); the plan does not name new agents, so the toast keeps "<agent>". The new agent continuing is wy-44.', (c) => {
  desktopChrome(c, 'Agents')
  agentsPage(c, [["Ana's machine 1", [{ ...A3, btns: BTN }, { ...A5, phase: 'Pausing: finishing its current change', extra: undefined, btns: BTN }]], ["Ana's machine 2", [{ ...A9, btns: BTN9 }]], ["Ben's machine 1", [{ ...A7, btns: BTN }]]], { toggle: 'All', runners: HAND, capacity: 'Capacity: 4 of 6 slots in use · 2 free' })
  toastD(c, 'Reassigned to <agent>')
})

// US-14 B2d (D25 3: on the board a button a role cannot use is shown disabled, with its rule)
phone('wy-07-gap-b2d-not-allowed.svg', 'B2d', 'a developer\'s agent card: "Reassign" disabled with "Only a maintainer can reassign a step"', 'Ben, a developer, on Agents (Mine): his agent-7 with "Pause" and "Stop", and "Reassign" shown disabled with its rule under the buttons (decided, D25 3). In a dashed annotation, the moment "Not allowed: only a maintainer can reassign a step" still shows: a request from a page loaded before Ben\'s role changed, kept until dismissed at the top of the page (§6.2). The rule line\'s place and the words after "Only a maintainer can" are PROPOSED (the template is decided).', (c) => {
  phoneTop(c, 'Agents')
  const w = MW - 2 * M
  c.toggle(MW - M - 112, 110, 'Mine')
  let y = 160
  c.text("Ben's machine 1", M, y, { size: 13, weight: 650, fill: C.muted })
  y += 10
  y = card(c, { ...A7, btns: BTN, off: ['Reassign'], rule: 'Only a maintainer can reassign a step' }, M, y, w) + 30
  inset(c, M, y, w, 104, 'Annotation: a page loaded before Ben\'s role changed')
  kept(c, 'Not allowed: only a maintainer can reassign a step', M + 12, y + 34, w - 24, 13)
  phoneBottom(c, 'Agents')
})

// US-15 B2c
overlay('wy-08-b2c-cancelled.svg', (() => { const c = new Canvas('x'); phoneTop(c, 'Now'); phoneNowBody(c); phoneBottom(c, 'Now'); return c.svg(MW, MH, '', '') })(),
  'B2c', 'the toast "Cancelled. Nothing was sent."', 'After "Pause" (web 08), the passkey prompt was cancelled: nothing was sent; the toast shows over Now (A5).', (c) => toastP(c, 'Cancelled. Nothing was sent.'))

// US-15 B2x
phone('wy-09-b2x-expired.svg', 'B2x', '"Expired: the request took too long to arrive. Try again." on the pause sheet', 'The service refused the pause because it arrived after `expiresAt`. The message stays on the sheet until dismissed; the person taps "Pause" again (B1).', (c) => {
  phoneTop(c, 'Now')
  phoneNowBody(c)
  phoneBottom(c, 'Now')
  phoneSheet(c, 530, (t) => {
    let y = t + 52
    c.text('Pause agents', M, y, { size: 20, weight: 700 })
    y += 18
    y = kept(c, 'Expired: the request took too long to arrive. Try again.', M, y, MW - 2 * M, 13) + 12
    y = option(c, 'My agents (2)', y, true) + 10
    y = option(c, 'This plan (2)', y, false) + 10
    y = option(c, "Everyone's (3)", y, false) + 22
    y = c.text('Each finishes its current change, pushes it and waits.', M, y, { size: 14, fill: C.muted, max: MW - 2 * M }) + 20
    c.button('Pause', M, y, { kind: 'primary', h: 44, size: 15, w: MW - 2 * M })
    c.button('Cancel', M, y + 54, { h: 44, size: 15, w: MW - 2 * M })
  })
})

// US-23 B6 Already paused
desk('wy-10-b6-already-paused.svg', 'B6', 'the second device: "Paused" within 5 s, then "Already paused"', 'Ana paused "My agents" on her phone; within 5 s her desktop shows the top bar chip, agent-3 "Paused" and agent-5 "Pausing: finishing its current change". She then presses "Pause" on agent-3 here: the toast "Already paused".', (c) => {
  desktopChrome(c, 'Agents', { pausing: 'Pausing: 1 of 2 paused · agent-5 is finishing its current change' })
  agentsPage(c, [["Ana's machine 1", [{ ...A3, phase: 'Paused', dot: 'paused', paused: true, btns: BTN9 }, { ...A5, phase: 'Pausing: finishing its current change', extra: undefined, btns: BTN }]], ["Ana's machine 2", [{ ...A9, btns: BTN9 }]]], { toggle: 'Mine', runners: RUNNERS.slice(0, 2) })
  toastD(c, 'Already paused')
})

// US-23 B6 Already done
overlay('wy-11-b6-already-done.svg', desktopNow(), 'B6', '"Already done by <person> <age> ago: <action>"', 'Ana acts on agent-7\'s fence alert from a page that had not caught up; Ben stopped and held agent-7 8 min ago. The toast names him. The `<action>` words, here the button\'s label "Stop and hold the step", are PROPOSED: the plan does not say whether <action> is a button label or a request type.', (c) => toastD(c, 'Already done by Ben 8 min ago: Stop and hold the step', undefined, { x: PX, y: DH - 72 }))

// US-18 C1 web push
phone('wy-12-c1-web-push.svg', 'C1', 'the urgent web push on a locked phone', 'The plan names this system screen and does not draw it (§6.1); drawn because US-18 reaches the person here. Text as §6.1 C1 and §6.2 "Push and Signal text": "<subject>. <why> Open: <link>", with the buttons "I\'ll take it" and "Open". The lock screen is the phone\'s own; the installed board\'s name "Control room" heads the notification.', (c) => {
  c.rect(0, 0, MW, MH, { fill: '#2B3242' })
  c.text('9:41', MW / 2, 150, { size: 72, weight: 300, fill: '#FFFFFF', anchor: 'middle' })
  c.text('Monday 1 April', MW / 2, 186, { size: 17, fill: '#D8DCE4', anchor: 'middle' })
  const y = 250
  const w = MW - 2 * M
  c.rect(M, y, w, 200, { r: 18, fill: '#F2F3F5', opacity: 0.96 })
  c.rect(M + 16, y + 16, 22, 22, { r: 6, fill: C.accent })
  c.text('Control room', M + 48, y + 33, { size: 13, weight: 650 })
  c.text('now', M + w - 16, y + 33, { size: 12, fill: C.muted, anchor: 'end' })
  c.text('PR #57 security read. Slack used up: P0 forecast 3 Apr, deadline 5 Apr. Open: …', M + 16, y + 62, { size: 15, max: w - 32, lh: 21 })
  const half = (w - 40) / 2
  c.button("I'll take it", M + 16, y + 136, { h: 44, size: 15, w: half })
  c.button('Open', M + 24 + half, y + 136, { h: 44, size: 15, w: half })
  c.rect(MW / 2 - 67, MH - 10, 134, 5, { r: 2.5, fill: '#FFFFFF', opacity: 0.8 })
})

// US-33 C3 on another device
phone('wy-13-c3-has-it.svg', 'C3', '"<person> has it · <age>" on another person\'s phone', 'Ben\'s phone: his own fence alert under "Yours" with "Ben has it · 8 min", and the 7.6 alert Ana took under "Team (owned by others)" as one line with "Ana has it · 20 min"; he owns no queued item, so "Nothing is waiting for you.".', (c) => {
  phoneTop(c, 'Now')
  benNow(c, 104)
  phoneBottom(c, 'Now')
})

// US-33 C3 resolved
phone('wy-14-c3-resolved.svg', 'C3', 'a link to an alert that has cleared: "Resolved <time> by <person>: <action>"', 'A pushed link to the 7.6 alert, opened after Ana accepted the assumption: it opens with "Resolved 09:42 by Ana: Accept assumption". The time is PROPOSED, and so is dropping the action buttons from a resolved alert (the plan does not say).', (c) => {
  phoneTop(c, 'Now')
  const w = MW - 2 * M
  const y = 116
  c.card(M, y, w, 236, { left: C.green })
  let e = c.text(Q76.subject, M + 20, y + 30, { size: 15, weight: 600, max: w - 36, lh: 21 })
  e = c.text(Q76.why, M + 20, e + 22, { size: 14 })
  e = c.text(Q76.rec, M + 20, e + 20, { size: 14, fill: C.muted, max: w - 36, lh: 19 })
  c.chip('Resolved 09:42 by Ana: Accept assumption', M + 20, e + 18, 'green')
  c.text(Q76.meta, M + 20, e + 70, { size: 13, fill: C.muted })
  c.text('Open', M + w - 20, e + 70, { size: 13, weight: 600, fill: C.accent, anchor: 'end' })
  phoneBottom(c, 'Now')
})

// US-33 gap: Hand to
phone('wy-15-gap-c3-hand-to.svg', 'C3 (gap)', 'choosing the person for "Hand to <person>"', '"Hand to <person>" moves an alert (§3.14), but the plan never says how the person is chosen or whether one who may not act can be chosen. PROPOSED: a sheet listing the roster, each with their role, and §6.3\'s words "Only a maintainer can accept this." under a person who may not take the alert\'s primary action (Ben may not accept 7.6: he is not its owner of record, §3.5).', (c) => {
  phoneTop(c, 'Now')
  phoneNowBody(c, { since: false })
  phoneBottom(c, 'Now')
  phoneSheet(c, 330, (t) => {
    let y = t + 52
    c.text('Hand to', M, y, { size: 20, weight: 700 })
    y += 20
    const w = MW - 2 * M
    c.rect(M, y, w, 74, { r: 10, fill: C.accentSoft, stroke: C.accent, sw: 1.5 })
    c.radio(M + 24, y + 28, true)
    c.text('Ben (developer)', M + 44, y + 33, { size: 15, weight: 600 })
    c.text('Only a maintainer can accept this.', M + 44, y + 55, { size: 13, fill: C.amber, weight: 600 })
    y += 94
    c.button('Hand to Ben', M, y, { kind: 'primary', h: 44, size: 15, w })
    c.button('Cancel', M, y + 54, { h: 44, size: 15, w })
  })
})

// US-34 C0 empty
desk('wy-16-c0-empty.svg', 'C0', 'empty: "Nothing new since you last looked."', 'Another morning: nothing happened since the last look, and nothing needs Ana. Both empty lines are the plan\'s (§6.2 "Now"); the counts stay as the plan\'s placeholders.', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  const y = since(c, PX, TOP + 64, PW, { title: 'Since you last looked (<duration>)', lines: [['Nothing new since you last looked.', C.muted]] }) + 60
  c.text('Nothing needs you right now.', PX, y, { size: 18, weight: 600 })
  c.text('<n> agents are working on <m> steps.', PX, y + 28, { size: 14, fill: C.muted })
})

// US-34 gap: a count's list
desk('wy-17-gap-c0-count-list.svg', 'C0 (gap)', 'the list a count of "Since you last looked" opens', '"each count opening its list" (US-34) has no layout or words in the plan. PROPOSED: a side sheet titled with the count\'s own words, one row per item in the alert-row style of "Team" (subject, facts, owner or resolver). Drawn for "1 stop (fence)": agent-7\'s fence refusal.', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  since(c, PX, TOP + 64, PW)
  c.card(PX, TOP + 190, 640, 300)
  c.card(PX + 672, TOP + 190, PW - 672, 300)
  c.scrim(DW, DH)
  const sx = sheet(c, '1 stop (fence)')
  c.card(sx + 32, 90, 560 - 64, 58, { left: C.red })
  listRow(c, sx + 36, 90, 560 - 68, FENCE.subject, 'Another example plan · P0', [FENCE.owner, C.green])
})

// US-17 C2w
desk('wy-18-c2w-took-over.svg', 'C2w', '"Took over <step> from <developer>\'s <machine label> (usage limit until <time>)"', 'A later moment than §6.0 (PROPOSED scenario): Ben\'s machine 1 reached its usage cap, and Ana\'s machine 2, with a free slot, took agent-7\'s step. Ana, the receiving developer, is told in "Since you last looked" (a `handoff-received` notice) with its action "Open step". The new agent\'s name is not in the plan, so its card keeps "<agent>"; its phase is a placeholder too.', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  const y = since(c, PX, TOP + 64, PW, { title: 'Since you last looked (<duration>)', lines: [['1 handoff', C.ink]], rows: [noticeRow(PX, PW, "Took over 7.3 from Ben's machine 1 (usage limit until 14:00).", undefined, [['Open step', 'primary']])] }) + 30
  sectionHead(c, 'Agents', PX, y, 'grey')
  c.toggle(PX + 640 - 112, y - 19, 'Mine')
  const w = 640
  let yy = y + 14
  yy = card(c, { name: '<agent>', where: "Ana's machine 2", step: '7.3 Sign-in', phase: '<phase> for <duration>', dot: 'writing', push: 'Last push <age> ago', lastSeen: '' }, PX, yy, w) + 10
  card(c, { ...A9, phase: 'Paused by Ben 09:12' }, PX, yy, w)
})

// US-17 A2h
desk('wy-19-a2h-handed-off.svg', 'A2h', '"Continued on <developer>\'s <machine label>: uses <developer>\'s usage", and the runners', 'The same PROPOSED moment as wy-18: agent-7\'s card says where its step went and whose usage it now uses; Runners shows Ben\'s machine 1 "Usage limit until 14:00", the capacity line\'s "limited until" part, and each runner\'s "Accepts handoffs" (§6.2 "Runners"), whose values are PROPOSED. The plan does not say whether this line sits on the old agent\'s card (drawn) or the new one\'s.', (c) => {
  desktopChrome(c, 'Agents')
  agentsPage(c, [["Ana's machine 1", [{ ...A3, btns: BTN }, { ...A5, btns: BTN }]], ["Ana's machine 2", [{ ...A9, vdc: undefined, btns: BTN9 }]], ["Ben's machine 1", [{ ...A7, phase: "Continued on Ana's machine 2: uses Ana's usage", dot: 'paused' }]]], {
    toggle: 'All', capacity: 'Capacity: 4 of 6 slots in use · 0 free · Ben limited until 14:00 · restores 2 slots at 14:00', runners: [
      { ...RUNNERS[0], hand: 'Accepts handoffs: critical path only' },
      { ...RUNNERS[1], count: '2 of 2 agents', hand: 'Accepts handoffs: yes' },
      { ...RUNNERS[2], state: 'Usage limit until 14:00', t: 'amber', count: '0 of 2 agents', use: '5-hour window 95% · week 41%', hand: 'Accepts handoffs: no' },
    ],
  })
})

// US-20 C5 queue
desk('wy-20-c5-escalated-queue.svg', 'C5', 'the review queue with an escalated item in red', 'A PROPOSED later moment: tomorrow 10:00, PR #57\'s slack reached one working day, so the item is urgent and reads "<subject>. Waiting on you is now making P0 late." in red. "Slack 1 working day" (the singular) and the age are PROPOSED.', (c) => {
  queuePage(c, [{ ...Q_PR57, facts: 'Another example plan · controls · P0 · 1 day · +212 −40 in 6 files', slack: 'Slack 1 working day', becomes: undefined, red: 'PR #57 crosses a security boundary and needs your read. Waiting on you is now making P0 late.' }, Q_DEC, Q_PKT, Q_DRAFT])
})

// US-20 C5 on Now
phone('wy-21-c5-escalated-now.svg', 'C5', 'the escalated item under "Urgent" on Now', 'The same moment on Ana\'s phone: the `escalated` alert keeps the subject and adds "Waiting on you is now making P0 late."; its why line is §6.5\'s "Slack used up: <tier> forecast <p50>, deadline <date>."; it carries `sec-read`\'s actions ("Read on GitHub", "Hold step"). Its age and owner line are PROPOSED values.', (c) => {
  phoneTop(c, 'Now')
  sectionHead(c, 'Urgent', M, 130, 'red')
  subHead(c, 'Yours', M, 160)
  const y = alertCard(c, { subject: `${PR57} Waiting on you is now making P0 late.`, why: 'Slack used up: P0 forecast 3 Apr, deadline 5 Apr.', buttons: [['Read on GitHub', 'primary'], ['Hold step', 'secondary']], owner: 'Ana has it · 1 day', meta: '1 day · Another example plan · P0', tone: 'red' }, M, 168, MW - 2 * M, { size: 15, btnH: 44, stack: true }) + 16
  alertCard(c, Q76_CARD(), M, y, MW - 2 * M, { size: 15, btnH: 44, stack: true })
  phoneBottom(c, 'Now')
})

// US-24 C6
desk('wy-22-c6-milestone.svg', 'C6', 'the milestone card "P0 built: exit demonstration due."', '§6.2\'s Now has no place for milestones (Urgent, At risk, Waiting for you, Agents). PROPOSED: a "Milestones" section under the strip. The card carries §6.5 `tier-built`\'s actions "Open checklist" and "Record demo"; the link words "Demo" and "UAT script" are PROPOSED. Below a dashed line, an annotation of another moment: `gate-passed` for Third example plan (in §6.0 its gate is still pending).', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  let y = since(c, PX, TOP + 64, PW) + 34
  sectionHead(c, 'Milestones', PX, y, 'green')
  const w = 640
  const ms = (yy: number, subject: string, facts: string, links: string[], b: [string, 'primary' | 'secondary'][]): number => {
    const h = links.length ? 132 : 108
    c.card(PX, yy, w, h, { left: C.green })
    c.text(subject, PX + 20, yy + 30, { size: 15, weight: 650 })
    c.text(facts, PX + 20, yy + 52, { size: 13, fill: C.muted })
    let lx = PX + 20
    for (const l of links) { c.text(l, lx, yy + 76, { size: 13, weight: 600, fill: C.accent }); lx += tw(l, 13, 600) + 24 }
    let bx = PX + 20
    for (const [label, k] of b) bx = c.button(label, bx, yy + h - 48, { kind: k }) + 8
    c.button('Open', bx, yy + h - 48, { kind: 'quiet' })
    return yy + h
  }
  y = ms(y + 14, 'P0 built: exit demonstration due.', 'Example plan · P0', ['Demo', 'UAT script'], [['Open checklist', 'primary'], ['Record demo', 'secondary']]) + 30
  c.line(PX, y, PX + w, y, C.faint, 'stroke-dasharray="6 5"')
  c.text('Annotation: another moment', PX + w + 16, y + 4, { size: 11, weight: 600, fill: C.faint })
  ms(y + 22, 'Third example plan passed its planning gate.', 'Third example plan', [], [['Sign off plan', 'primary'], ['Open plan', 'secondary']])
})

// US-36 C7 snooze anyway
phone('wy-23-c7-snooze-anyway.svg', 'C7', '"Snooze (becomes urgent at <time> anyway)"', 'PR #57 opened on Ana\'s phone tomorrow at 09:30 (a PROPOSED moment): it becomes urgent at 10:00, so a snooze would outlive its slack and the snooze button reads "Snooze (becomes urgent at 10:00 anyway)". The plan says "the button" (one); whether both snooze choices collapse into it is PROPOSED. "Becomes urgent 10:00" follows §6.2\'s clock rule for today.', (c) => {
  phoneTop(c, 'Now')
  const w = MW - 2 * M
  const ix = M + 18
  const iw = w - 36
  c.card(M, 116, w, 352, { left: C.amber })
  let y = c.text(PR57, ix, 144, { size: 15, weight: 600, max: iw, lh: 21 })
  y = c.text('Slack 1 working day.', ix, y + 22, { size: 14 })
  y = c.text('Becomes urgent 10:00', ix, y + 22, { size: 14, weight: 600, fill: C.amber })
  y = c.text('+212 −40 in 6 files · View diff', ix, y + 22, { size: 13, fill: C.muted })
  y += 18
  c.button('Read on GitHub', ix, y, { kind: 'primary', h: 44, size: 15, w: iw })
  y += 52
  const half = (iw - 6) / 2
  c.button('Hold step', ix, y, { h: 44, size: 14, w: half })
  c.button('Open', ix + half + 6, y, { kind: 'quiet', h: 44, size: 14, w: half })
  y += 52
  c.button('Snooze (becomes urgent at 10:00 anyway)', ix, y, { h: 44, size: 14, w: iw })
  y += 70
  c.text('1 day · Another example plan · P0', ix, y, { size: 13, fill: C.muted })
  c.text('Ana has it · 1 day', ix, y + 20, { size: 13, weight: 600, fill: C.green })
  phoneBottom(c, 'Now')
})

// US-36 C7 saved
overlay('wy-24-c7-saved.svg', desktopNotifications(), 'C7', '"Notification settings saved."', 'Web 16 after "Save": the toast "Notification settings saved." (§6.2 "Notifications").', (c) => toastD(c, 'Notification settings saved.'))

// US-36 gap: web push blocked
overlay('wy-25-gap-c7-push-blocked.svg', desktopNotifications(), 'C7 (gap)', 'web push blocked by the browser', 'The plan has no state for a browser that blocks notifications, though "Web push" is the urgent channel until Signal\'s input exists (§3.14). PROPOSED words and placement: a notice beside the channels.', (c) => {
  const x = PX + 784
  const w = RIGHT - x
  c.rect(x, TOP + 76, w, 104, { r: 10, fill: C.amberSoft, stroke: '#EFD9AE' })
  c.text('Web push is blocked in this browser.', x + 18, TOP + 104, { size: 14, weight: 650, fill: C.amber, max: w - 36 })
  c.text('Allow notifications for this site in the browser\'s settings, then come back here.', x + 18, TOP + 130, { size: 13, fill: C.ink, max: w - 36, lh: 19 })
})

// US-19 C4 empty
desk('wy-26-c4-empty.svg', 'C4', 'empty: "The queue is empty."', 'The review queue with nothing in it. Hiding "Start reviewing" and "Clear what blocks <tier>" when empty is PROPOSED.', (c) => {
  desktopChrome(c, 'Review queue')
  pageTitle(c, 'Review queue')
  c.text('The queue is empty.', PX, TOP + 120, { size: 16, fill: C.muted })
})

// US-37 C4s end
desk('wy-27-c4s-end.svg', 'C4s', 'the end of a review session: "Queue clear."', 'The review session after its last item: "Queue clear." Below a dashed line, the other ending of §6.2, "<n> left, none urgent.", with a PROPOSED count.', (c) => {
  desktopChrome(c, 'Review queue')
  c.card(PX, TOP + 60, 740, 200)
  c.text('Queue clear.', PX + 370, TOP + 170, { size: 24, weight: 650, anchor: 'middle' })
  c.line(PX, TOP + 300, PX + 740, TOP + 300, C.faint, 'stroke-dasharray="6 5"')
  c.text('Annotation: the other ending', PX + 756, TOP + 304, { size: 11, weight: 600, fill: C.faint })
  c.card(PX, TOP + 330, 740, 200)
  c.text('1 left, none urgent.', PX + 370, TOP + 440, { size: 24, weight: 650, anchor: 'middle' })
})

// US-41 C4b ticked
desk('wy-28-c4b-ticked.svg', 'C4b', 'review queue items ticked: "Approve <n> · one passkey"', 'From P2, a tick box per approval (§6.2). Decided (D25 7): only review packets can be ticked; a decision batch is opened, read and accepted at its end, so it has no box (nor do PR #57\'s read, a GitHub review, or the draft, a PR). The packet is ticked: "Approve 1 · one passkey". The button\'s place beside "Start reviewing" is PROPOSED.', (c) => {
  queuePage(c, [Q_PR57, Q_DEC, { ...Q_PKT, tick: true }, Q_DRAFT], { top: (x) => { c.button('Approve 1 · one passkey', x, TOP + 70, { kind: 'primary', h: 36, size: 14 }) } })
})

// US-41 gap: per-item results
desk('wy-29-gap-c4b-results.svg', 'C4b (gap)', 'each item\'s own result after a batch approval', '"each shows its own result" (US-41) has no words. PROPOSED: a chip on each approved item in place of its slack, "Approved" for the packet. The decision batch is not part of a ticked approval (decided, D25 7), so it keeps its slack and is accepted only at the end of the batch itself.', (c) => {
  queuePage(c, [Q_PR57, Q_DEC, { ...Q_PKT, tick: true, result: ['Approved', 'green'] }, Q_DRAFT])
})

// US-49 gap: retro draft row
desk('wy-30-gap-c4-retro-draft.svg', 'C4 (gap)', 'the weekly slip retro as a `draft` in the review queue', 'US-49\'s draft is queued as a `draft` ("<kind> draft ready for <plan>.", §6.5) but its kind has no name. PROPOSED: "Slip retro". Its age is "just now"; its read time keeps the plan\'s "~<m> min". The split and the three largest waits are in the draft itself (a PR), not on the board.', (c) => {
  queuePage(c, [Q_PR57, Q_DEC, Q_PKT, Q_DRAFT, { group: 'Drafts to approve', subject: 'Slip retro draft ready for Example plan.', facts: 'Example plan · just now', slack: 'No deadline', read: '~<m> min' }])
})

// US-21 D3
overlay('wy-31-d3-saved.svg', desktopPlan(), 'D3', '"Deadlines saved. Forecast updated." and the new P2 deadline', 'After "Save deadlines" with P2 set to 31 May 2030 (web 04): the toast, and the P2 tile now with "Deadline 31 May 2030" and the chip "At risk" (forecast 20 May, likely by 3 Jun, as web 04 previewed). The other maintainers get a `notice` (Dana\'s, wy-45).', (c) => {
  const tW = (PW - 32) / 3
  const x = PX + 2 * (tW + 16)
  const sy = TOP + 70
  c.card(x, sy, tW, 132)
  c.text('P2', x + 16, sy + 26, { size: 15, weight: 700 })
  c.text('0 of 7 steps', x + 46, sy + 26, { size: 13, fill: C.muted })
  c.chip('At risk', x + tW - 16 - c.chipW('At risk'), sy + 10, 'amber')
  c.bar(x + 16, sy + 38, tW - 32, 0)
  c.fit('Forecast 20 May, likely by 3 Jun', x + 16, sy + 66, tW - 32, { size: 12, fill: C.muted })
  c.text('Deadline 31 May 2030', x + 16, sy + 86, { size: 12, weight: 600 })
  c.text('Why at risk', x + 16, sy + 108, { size: 12, weight: 600, fill: C.accent })
  toastD(c, 'Deadlines saved. Forecast updated.', undefined, { x: PX + 330, y: DH - 92 })
})

// deadlines sheet for Another example plan
const deadlinesAnother = (c: Canvas, p0: string, p0focus: boolean, p1: string, p1focus: boolean, mid: (y: number) => number): void => {
  desktopChrome(c, 'Plans')
  dimmed(c, 'Another example plan')
  const sx = sheet(c, 'Deadlines for Another example plan', 600)
  const fx = sx + 72
  const ix = sx + 240
  const iw = DW - 32 - ix
  let y = 96
  c.text('P0', sx + 32, y + 24, { size: 15, weight: 700 })
  c.field(fx, y, 150, p0, { focus: p0focus })
  c.fit('Forecast 3 Apr, likely by 10 Apr', ix, y + 23, iw, { size: 13, fill: C.muted })
  y = mid(y + 50)
  c.text('P1', sx + 32, y + 24, { size: 15, weight: 700 })
  c.field(fx, y, 150, p1, { focus: p1focus, hint: p1 === 'No deadline' })
  c.fit('Forecast 24 Apr, likely by 3 May', ix, y + 23, iw, { size: 13, fill: C.muted })
  y += 70
  c.button('Save deadlines', sx + 32, y, { kind: 'primary', h: 38, size: 14 })
  c.button('Cancel', sx + 32 + c.btnW('Save deadlines', 14) + 10, y, { h: 38, size: 14 })
}

// US-22 D4
desk('wy-32-d4-revising.svg', 'D4', 'revising a deadline: "Reason (required) · Why is it moving?"', 'Another example plan\'s P0 moved from 5 Apr 2030 to its likely date, 10 Apr 2030 (the "Use likely date (10 Apr)" lever of web 14). Once the date differs from its deadline the reason is required. Under a dashed line, an annotation of what the tier shows after saving; its "+3 working days" and the "<why>" are PROPOSED values.', (c) => {
  deadlinesAnother(c, '10 Apr 2030', true, 'No deadline', false, (y) => {
    const fx = DW - 600 + 72
    const w = DW - 32 - fx
    c.rect(fx, y, w, 46, { r: 8, fill: C.greenSoft })
    c.fit('→ On track (likely by 10 Apr)', fx + 14, y + 29, w - 28, { size: 13, weight: 600, fill: C.green })
    y += 64
    c.text('Reason (required) · Why is it moving?', fx, y, { size: 13, weight: 650 })
    c.field(fx, y + 10, w, 'Why is it moving?', { hint: true, focus: false })
    y += 66
    c.line(fx, y, DW - 32, y, C.faint, 'stroke-dasharray="6 5"')
    c.text('Annotation: after "Save deadlines"', fx, y + 20, { size: 11, weight: 600, fill: C.faint })
    c.text('Moved 1 time · First set 5 Apr 2030 · +3 working days', fx, y + 44, { size: 12, weight: 600, fill: C.amber })
    c.text('5 Apr 2030 → 10 Apr 2030, Ana, 1 Apr 2030: <why>', fx, y + 66, { size: 12, fill: C.muted })
    c.line(fx, y + 84, DW - 32, y + 84, C.faint, 'stroke-dasharray="6 5"')
    return y + 104
  })
})

// US-22 D4d
desk('wy-33-d4d-refused.svg', 'D4d', '"P1\'s deadline can\'t be before P0\'s."', 'Ana enters 1 Apr 2030 for P1 of Another example plan, before P0\'s 5 Apr 2030; the refusal stays on the sheet until dismissed and nothing changes. (A developer sees "Set deadlines" disabled with its rule, decided by D25 3, so "Not allowed: only a maintainer can set deadlines" comes only from a page loaded before a role change.)', (c) => {
  deadlinesAnother(c, '5 Apr 2030', false, '1 Apr 2030', true, (y) => {
    const fx = DW - 600 + 72
    return kept(c, "P1's deadline can't be before P0's.", fx, y, DW - 32 - fx) + 24
  })
})

// US-27 gap E4
desk('wy-34-gap-e4-refused.svg', 'E4 (gap)', '"Refused: <agent>\'s invitation does not allow merging", on the agent\'s card', 'The merge gate refused agent-9\'s merge, and the dispatcher a claim outside its invitation. The plan lists both lines among request outcomes (§6.2) but the refused action is the agent\'s, not a person\'s request, so who sees them, and where, is open. PROPOSED: on the invited agent\'s card, kept until the PR moves on. A PROPOSED moment: agent-9 working, not paused.', (c) => {
  desktopChrome(c, 'Agents')
  agentsPage(c, [["Ana's machine 1", [{ ...A3, btns: BTN }, { ...A5, btns: BTN }]], ["Ana's machine 2", [{ ...A9, phase: 'Writing code for <duration>', dot: 'writing', paused: false, notes: [["Refused: agent-9's invitation does not allow merging", C.red], ["Refused: step 7.21 is outside agent-9's invitation", C.red]], btns: BTN }]]], { toggle: 'Mine', runners: RUNNERS.slice(0, 2) })
})

// US-28 E5 board
desk('wy-35-e5-board-revoked.svg', 'E5', 'the board after "Revoke": the agent "Revoked", its step "Free"', 'Ana revoked agent-9 from Keyring: the card reads "Revoked" and its step "Free"; the toast "Revoked" is §6.2\'s outcome message. Dropping the buttons on a revoked agent\'s card, and writing the step state on the card, are PROPOSED.', (c) => {
  desktopChrome(c, 'Agents')
  agentsPage(c, [["Ana's machine 1", [{ ...A3, btns: BTN }, { ...A5, btns: BTN }]], ["Ana's machine 2", [{ ...A9, phase: 'Revoked', dot: 'paused', notes: [['7.18 People room: Free', C.muted]] }]]], { toggle: 'Mine', runners: RUNNERS.slice(0, 2) })
  toastD(c, 'Revoked')
})

// US-25 I3
desk('wy-36-i3-answered.svg', 'I3', '"Answered by <person>: Accept assumption"', 'agent-3\'s ask after Ana tapped "Accept assumption" and confirmed the passkey: the chip "Answered by Ana: Accept assumption" replaces "Waiting for Ana · 25 min"; removing the buttons from an answered ask is PROPOSED. Ben\'s typed reply stays, marked "(not asked)".', (c) => peopleRoom(c, 'answered'))

// US-25 I empty
desk('wy-37-i-empty.svg', 'I1', 'empty: "No messages yet."', 'A people room before any message (Flow I alternate states).', (c) => peopleRoom(c, 'empty'))

// US-26 G2 waiting
desk('wy-38-g2-taking-in.svg', 'G2', '"Taking in 2 branches…"', 'After "Take in 2" and the passkey: the maintainer\'s runner re-commits each branch; until its `ack` the group reads "Taking in 2 branches…". The disabled button is PROPOSED.', (c) => queuePage(c, [Q_PR57, Q_DEC, Q_PKT, Q_DRAFT], { takeIn: 'taking' }))

// US-26 G3
desk('wy-39-g3-taken-in.svg', 'G3', '"Taken in: 1. Skipped: 1." with "Changed after you approved it"', 'The result, drawn with one skip to show both lines of §6.2: 7.10 taken in, its PR open; 7.11 skipped because its branch moved after the approval. The PR link\'s place and its "PR #<n> open" words (from the graph\'s step states) are PROPOSED.', (c) => {
  queuePage(c, [Q_PR57, Q_DEC, Q_PKT, Q_DRAFT], { takeIn: 'done' })
  toastD(c, 'Taken in: 1. Skipped: 1.')
})

// US-55 C1/C2
desk('wy-40-c55-integrity-alerts.svg', 'C2', 'urgent "<room> went back in time…" and "<writer> signed two different versions of <key>."', 'Two urgent integrity alerts (§6.5 `room-rollback`, `equivocation`), plan-wide, so owned by nobody until a maintainer takes one. The room name follows §3.3 ("<plan> · agents"); the versions, the writer and the key are PROPOSED values. Unowned urgent integrity alerts show as full cards for every maintainer (decided, D25 8); placing them under "Yours" is PROPOSED.', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  let y = TOP + 76
  sectionHead(c, 'Urgent', PX, y, 'red')
  subHead(c, 'Yours', PX, y + 26)
  const w = 720
  y = alertCard(c, { subject: 'Example plan · agents went back in time: it was at version 1204, it is now at 1187.', why: "Records may be missing or old. A maintainer checks the room's host.", buttons: [['Open the room', 'primary']], ownerTake: true, meta: 'just now · Example plan', tone: 'red' }, PX, y + 34, w) + 16
  alertCard(c, { subject: 'agent-7 signed two different versions of activity/agent-7.', why: 'Both are kept as evidence. A maintainer decides whether to remove the writer.', buttons: [['Open the objects', 'primary'], ['Remove agent-7', 'secondary']], ownerTake: true, meta: 'just now · Another example plan', tone: 'red' }, PX, y, w)
})

// US-55 gap: the objects
desk('wy-41-gap-c55-objects.svg', 'C2 (gap)', '"Open the objects": the two signed versions', '"Open the objects", "Open the room" and "Open the anchor" (§6.5) lead to screens the plan never describes. PROPOSED: a side sheet with the alert\'s subject and why line, and the two versions side by side, each with its writer and signing time; their content stands as grey bars. The labels "Version 1", "Version 2" and "Signed <time>" are PROPOSED.', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  c.card(PX, TOP + 70, 720, 300)
  c.scrim(DW, DH)
  const sx = sheet(c, 'Two versions of activity/agent-7', 640)
  c.text('agent-7 signed two different versions of activity/agent-7.', sx + 32, 92, { size: 14, weight: 600, max: 576 })
  c.text('Both are kept as evidence. A maintainer decides whether to remove the writer.', sx + 32, 118, { size: 13, fill: C.muted, max: 576 })
  const bw = (640 - 64 - 16) / 2
  ;['Version 1', 'Version 2'].forEach((v, i) => {
    const x = sx + 32 + i * (bw + 16)
    c.card(x, 150, bw, 300)
    c.text(v, x + 16, 178, { size: 14, weight: 650 })
    c.text(`agent-7 · Signed 09:3${6 + i}`, x + 16, 200, { size: 12, fill: C.muted })
    for (let k = 0; k < 8; k++) c.rect(x + 16, 222 + k * 26, 80 + ((k * 37 + i * 23) % 150), 10, { r: 5, fill: k === 3 ? C.redSoft : C.greySoft })
  })
  c.button('Remove agent-7', sx + 32, 480, { kind: 'danger', h: 38, size: 14 })
})

// US-13: no free slot (D25 5)
desk('wy-42-gap-b5-no-free-slot.svg', 'B5', 'Reassign when no runner has a free slot, and the step waiting', 'A PROPOSED moment: no runner that accepts handoffs has a free slot. The sheet offers "Any free agent" with §6.0\'s line "No runner has a free slot now. The step goes to the first slot that frees."; "Reassign" may still be sent. In a dashed annotation, the step\'s row in the graph afterwards: 7.8 Dispatcher "Waiting for a free agent" until the next slot frees, when it starts there (decided, D25 5).', (c) => {
  desktopChrome(c, 'Plans')
  dimmed(c, 'Example plan')
  const sx = sheet(c, 'Reassign 7.8')
  const w = DW - 32 - sx - 32
  c.text('To', sx + 32, 104, { size: 14, weight: 650 })
  c.rect(sx + 32, 120, w, 50, { r: 10, fill: C.accentSoft, stroke: C.accent, sw: 1.5 })
  c.radio(sx + 56, 145, true)
  c.text('Any free agent', sx + 76, 150, { size: 14, weight: 600 })
  c.text('No runner has a free slot now. The step goes to the first slot that frees.', sx + 32, 200, { size: 13, fill: C.amber, weight: 600, max: w })
  c.button('Reassign', sx + 32, 248, { kind: 'primary', h: 38, size: 14 })
  c.text('The current agent pauses and hands off first.', sx + 32, 314, { size: 13, fill: C.muted })
  // annotation: the graph row afterwards
  const ay = 380
  inset(c, sx + 24, ay, w + 16, 128, 'Annotation: after "Reassign", the step\'s row in the graph')
  const ry = ay + 46
  c.card(sx + 36, ry, w - 8, 52)
  c.chevron(sx + 58, ry + 26, 'right', C.faint)
  c.text('7.8 Dispatcher', sx + 76, ry + 31, { size: 13 })
  c.text('Waiting for a free agent', sx + 210, ry + 31, { size: 12, weight: 600, fill: C.amber })
  c.text('0 of 1', sx + w - 110, ry + 31, { size: 12, fill: C.muted })
  c.bar(sx + w - 66, ry + 23, 40, 0)
})

// US-13: the new agent continues after a reassign (D25 5)
desk('wy-44-b5-new-agent-continues.svg', 'B5', 'the new agent continuing on 7.8 after a reassign', 'The moment after wy-06: agent-5 handed off, ended and freed its slot (Ana\'s machine 1 now "1 of 2 agents"); Ana\'s machine 2, the runner with the most free slots that accepts handoffs (D25 5), runs the new agent on 7.8 Dispatcher, which starts by reading the pushed branch and agent-5\'s handoff note ("Reading", §3.8). The plan does not name new agents, so its card keeps "<agent>"; its age and "Last push 12 min ago" (the branch\'s last push, agent-5\'s at 09:28) are PROPOSED, and so are the "Accepts handoffs" values.', (c) => {
  desktopChrome(c, 'Agents')
  agentsPage(c, [["Ana's machine 1", [{ ...A3, btns: BTN }]], ["Ana's machine 2", [{ ...A9, btns: BTN9 }, { name: '<agent>', where: "Ana's machine 2", step: '7.8 Dispatcher', phase: 'Reading for 1 min', dot: 'writing', push: 'Last push 12 min ago', lastSeen: '', btns: BTN }]], ["Ben's machine 1", [{ ...A7, btns: BTN }]]], {
    toggle: 'All', capacity: 'Capacity: 4 of 6 slots in use · 2 free',
    runners: [{ ...HAND[0], count: '1 of 2 agents' }, { ...HAND[1], count: '2 of 2 agents' }, HAND[2]],
  })
})

// US-22: the deadline move as the other maintainer sees it (Dana, §6.0's second maintainer)
desk('wy-45-d4-deadline-moved-notice.svg', 'D4', 'the `deadline-moved` notice on the other maintainer\'s Now', 'Dana, §6.0\'s second maintainer (she has no runner), the next time she opens Now after Ana moved P1 of Example plan: the `deadline-moved` notice "Ana moved P1 of Example plan from 1 Apr 2030 to 15 Apr 2030: waiting on the room host" with its action "Open deadlines" (§6.5), in "Since you last looked"; under it, the urgent items she does not own as Team lines. The notice row\'s layout is PROPOSED (the same as wy-04\'s).', (c) => {
  desktopChrome(c, 'Now', { who: 'Dana' })
  pageTitle(c, 'Now')
  let y = since(c, PX, TOP + 64, PW, { title: 'Since you last looked (<duration>)', lines: [], rows: [noticeRow(PX, PW, 'Ana moved P1 of Example plan from 1 Apr 2030 to 15 Apr 2030: waiting on the room host', undefined, [['Open deadlines', 'primary']])] }) + 40
  sectionHead(c, 'Urgent', PX, y, 'red')
  subHead(c, 'Team (owned by others)', PX, y + 28)
  y += 38
  const w = 760
  c.card(PX, y, w, 58, { left: C.red })
  listRow(c, PX, y, w, Q76.subject, 'Example plan · P1', [Q76.owner, C.green])
  y += 70
  c.card(PX, y, w, 58, { left: C.red })
  listRow(c, PX, y, w, FENCE.subject, 'Another example plan · P0', [FENCE.owner, C.green])
})

// US-37: "?" help, the review session's key line enlarged
overlay('wy-46-c4s-help.svg', desktopReviewSession(), 'C4s', '"?" help: the key line enlarged', 'Web 15 after pressing "?": the help is the session\'s key line enlarged, the same eight keys and words (§6.2 "Review session": j next, k previous, a the primary action, h hold, o open on GitHub, t take, s snooze, ? help), over the session. The dialog\'s title "Keys" and its close mark are PROPOSED.', (c) => {
  c.scrim(DW, DH)
  const w = 760, h = 330, x = PX + (PW - w) / 2, y = 250
  c.card(x, y, w, h)
  c.text('Keys', x + 32, y + 48, { size: 20, weight: 650 })
  c.close(x + w - 34, y + 40)
  const keys: [string, string][] = [['j', 'next'], ['k', 'previous'], ['a', 'the primary action'], ['h', 'hold'], ['o', 'open on GitHub'], ['t', 'take'], ['s', 'snooze'], ['?', 'help']]
  keys.forEach(([k, l], i) => {
    const kx = x + 32 + (i % 2) * 360
    const ky = y + 96 + Math.floor(i / 2) * 56
    c.rect(kx, ky, 40, 40, { r: 7, fill: C.surface, stroke: '#B8BEC7' })
    c.text(k, kx + 20, ky + 27, { size: 20, weight: 600, anchor: 'middle', family: MONO })
    c.text(l, kx + 56, ky + 27, { size: 18 })
  })
})

// US-55: "Open the room" and "Open the anchor" (the side sheets beside wy-41's "Open the objects")
desk('wy-47-gap-c55-room.svg', 'C2 (gap)', '"Open the room": the room\'s history around the rollback', '"Open the room" (§6.5 `room-rollback`) opens a side sheet like wy-41\'s: the alert\'s subject and why line, then the room\'s versions as the service last saw them beside what the room holds now. PROPOSED: the sheet\'s title, the column heads, the rows (writers and keys in §3.4\'s key shapes) and the line naming the missing versions; the record bodies stand as grey bars. No action: a maintainer checks the room\'s host (§6.5).', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  c.card(PX, TOP + 70, 720, 300)
  c.scrim(DW, DH)
  const sx = sheet(c, 'Example plan · agents', 640)
  c.text('Example plan · agents went back in time: it was at version 1204, it is now at 1187.', sx + 32, 92, { size: 14, weight: 600, max: 576, lh: 20 })
  c.text("Records may be missing or old. A maintainer checks the room's host.", sx + 32, 140, { size: 13, fill: C.muted, max: 576 })
  const cols = ['Version', 'Writer', 'Key', 'Signed']
  const cx = [sx + 32, sx + 112, sx + 232, sx + 520]
  cols.forEach((t, i) => c.text(t, cx[i], 184, { size: 12, weight: 650, fill: C.muted }))
  c.rect(sx + 24, 200, 592, 64, { r: 8, fill: C.redSoft })
  c.text('Versions 1188 to 1204 were seen before and are not in the room now.', sx + 40, 238, { size: 13, weight: 600, fill: C.red, max: 560 })
  const rows: [string, string, string, string][] = [
    ['1187', 'agent-5', 'activity/agent-5', '09:20'],
    ['1186', 'runner:ana-1', 'claim/example-plan:build:7.8/1', '09:19'],
    ['1185', 'agent-3', 'activity/agent-3', '09:15'],
    ['1184', 'service', 'alert/example-plan:7.6', '09:15'],
  ]
  rows.forEach((r, k) => {
    const ry = 296 + k * 40
    c.line(sx + 24, ry - 22, sx + 616, ry - 22)
    r.forEach((v, i) => c.text(v, cx[i], ry, { size: 13, family: i === 2 ? MONO : undefined }))
  })
})
desk('wy-48-gap-c55-anchor.svg', 'C2 (gap)', '"Open the anchor": the room\'s checkpoints beside the git anchor', '"Open the anchor" (§6.5 `checkpoint-mismatch`) opens a side sheet like wy-41\'s: the alert\'s subject and why line, then the room\'s own checkpoints beside the git anchor\'s, the first that differs marked. PROPOSED: the sheet\'s title, the column heads, the checkpoint numbers and short hashes, and the "Differs" mark. No action: a maintainer compares the room with the anchor (§6.5; `crctl verify <plan>` does it in the terminal).', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  c.card(PX, TOP + 70, 720, 300)
  c.scrim(DW, DH)
  const sx = sheet(c, 'Example plan · agents and the git anchor', 640)
  c.text("Example plan · agents's record of its own history does not match what we hold.", sx + 32, 92, { size: 14, weight: 600, max: 576, lh: 20 })
  c.text('Something already signed was changed. A maintainer compares it with the git anchor.', sx + 32, 140, { size: 13, fill: C.muted, max: 576 })
  const bw = (640 - 64 - 16) / 2
  const data: [string, string, string][] = [['Checkpoint 12', '3c9a1f0', '3c9a1f0'], ['Checkpoint 13', '8be2d47', '8be2d47'], ['Checkpoint 14', '51f0c9e', 'd07a6b2'], ['Checkpoint 15', '9a4e113', '—']]
  ;["The room's record", 'The git anchor'].forEach((t, i) => {
    const x = sx + 32 + i * (bw + 16)
    c.card(x, 176, bw, 236)
    c.text(t, x + 16, 204, { size: 14, weight: 650 })
    data.forEach(([cp, a, b], k) => {
      const ry = 244 + k * 42
      const diff = a !== b
      if (diff) c.rect(x + 8, ry - 20, bw - 16, 34, { r: 6, fill: C.redSoft })
      c.text(cp, x + 16, ry, { size: 13 })
      c.text(i ? b : a, x + bw - 16, ry, { size: 13, family: MONO, anchor: 'end', fill: diff ? C.red : C.ink })
    })
  })
  c.text('Differs from checkpoint 14', sx + 32, 444, { size: 13, weight: 600, fill: C.red })
})

// US-35 gap: after taking an at-risk alert
desk('wy-43-gap-c5r-risk-accepted.svg', 'C5r (gap)', 'the at-risk card after "Take it" with "Accept the risk until"', 'After Ana takes the at-risk alert and accepts the risk until 3 Apr 2030 (web 14), the plan does not say what the card shows. PROPOSED: the owner line "Ana has it · just now" (§3.14\'s form) and the line "Risk accepted until 3 Apr 2030" in amber.', (c) => {
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  const y = since(c, PX, TOP + 64, PW) + 40
  sectionHead(c, 'At risk', PX, y, 'amber')
  alertCard(c, { ...RISK_CARD, ownerTake: false, owner: 'Ana has it · just now', becomes: 'Risk accepted until 3 Apr 2030' }, PX, y + 14, 640)
})

// ================================================================ the Keyring frames (mockup kit)
const KTOP = HEADER_BOTTOM + 24
const KBOTTOM = 800 - 34 - 64
const KRIGHT = CONTENT_X + CONTENT_W
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const ERROR = tok('color.error') as string
const INK = tok('button.primary.fill') as string
const ABOVE = "pushed above the tabs, like the plan's other Control room screens (§6.3)."
const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${KRIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }
const chevron = (s: Screen, cy: number): void => { s.parts.push(`<path d="M${KRIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`) }
const fact = (s: Screen, label: string, value: string, y: number): number => s.text(value, s.label(label, y) + 2, { lineHeight: 24 }) + 10
const destructive = (s: Screen, label: string, y: number): number => {
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="48" rx="${tok('button.primary.radius')}" fill="${ERROR}"/>`, `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 30}" font-size="18" font-weight="600" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`)
  return y + 48
}
const agentRow = (s: Screen, name: string, step: string, where: string, word: string, y: number): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 120 })
  const ww = textWidth(word, 14, true)
  s.text(word, y + 2, { size: 14, bold: true, color: MUTED, x: KRIGHT - 24 - ww, width: ww + 4 })
  chevron(s, y + 22)
  let yy = s.text(step, y + 26, { size: 16, width: CONTENT_W - 30 })
  yy = s.text(where, yy + 2, { size: 14, color: MUTED, width: CONTENT_W - 30 })
  rule(s, yy + 10)
  return yy + 22
}
const linkRow = (s: Screen, label: string, y: number): number => {
  s.text(label, y + 4, { bold: true, width: CONTENT_W - 30 })
  chevron(s, y + 16)
  rule(s, y + 40)
  return y + 52
}
/** §6.0's Keyring list (D25 1): the team's name (D25 2), then "Yours", then "Team". */
const agentsList = (s: Screen, y: number): number => {
  y = s.text('Example team', y, { size: 16, color: MUTED }) + 14
  y = s.text('Yours', y, { size: 14, bold: true, color: MUTED }) + 8
  y = agentRow(s, 'agent-3', '7.6 Room port', "Ana's machine 1 · last push 25 min ago", 'Waiting for you', y)
  y = agentRow(s, 'agent-5', '7.8 Dispatcher', "Ana's machine 1 · last push 12 min ago", 'Working', y)
  y = agentRow(s, 'agent-9', '7.18 People room', "Ana's machine 2 · last push 40 min ago", 'Paused', y)
  y = s.text('Team', y + 4, { size: 14, bold: true, color: MUTED }) + 8
  return agentRow(s, 'agent-7', '7.3 Sign-in', "Ben's machine 1 · last push 12 min ago", 'Working', y)
}
const spinner = (s: Screen, y: number): number => {
  const cx = CONTENT_X + CONTENT_W / 2
  s.parts.push(`<circle cx="${cx}" cy="${y + 30}" r="24" fill="none" stroke="${SOFT}" stroke-width="5"/>`, `<path d="M${cx} ${y + 6} a24 24 0 0 1 24 24" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`)
  return y + 76
}
const band = (s: Screen, text: string, y: number): number => {
  const lines = wrap(text, CONTENT_W - 28, 16).length
  const h = lines * 22 + 22
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${INK}" fill-opacity="0.06" stroke="${MUTED}" stroke-width="1"/>`)
  s.text(text, y + 11, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22 })
  return y + h + 16
}

const KY: Mockup[] = [
  {
    file: 'ky-01-e-agents-list-invite.svg',
    title: 'PROPOSED drawing · E entry: the agents list with "Invite an agent" (control room §6.1 Flow E, §6.3; the plan\'s words)',
    draw: (s) => {
      s.header('Control room')
      let y = agentsList(s, KTOP)
      y = linkRow(s, '4 decisions to accept', y + 4)
      linkRow(s, 'Invite an agent', y)
    },
    omits: { tabBar: ABOVE, primary: 'a list; rows open the agent, the batch or the invitation.' },
    notes: ['Flow E\'s entry: "Invite an agent", the last row of the agents list, for maintainers only (P2; hidden from developers, as D25 3 decides for Keyring). Rows and words from §6.0\'s Keyring list: "Yours", then "Team" (D25 1), under the team\'s name (D25 2), with P1\'s "4 decisions to accept" under it.', 'The row style of the last two rows, the team line\'s place and the section labels\' style are PROPOSED.'],
  },
  {
    file: 'ky-02-gap-e1-pre-scan.svg',
    title: 'PROPOSED drawing · E1 (gap): Invite an agent before scanning (control room §6.3; PROPOSED buttons)',
    draw: (s) => {
      s.header('Invite an agent')
      s.body("Scan the code your agent's machine shows, or paste it.", KTOP + 10)
      const y = s.primaryButton('Scan code', KBOTTOM - 60)
      s.secondaryButton('Paste code', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['Keyring 07 draws this screen after scanning; the plan gives its first state no buttons. PROPOSED: Connect\'s "Scan code" and "Paste code" (§6.3), so both scan screens read alike.', 'The line is the plan\'s.'],
  },
  {
    file: 'ky-03-e1w-waiting.svg',
    title: 'PROPOSED drawing · E1: Waiting for approval (control room §6.3; the plan\'s words)',
    draw: (s) => {
      s.header('Invite an agent')
      let y = spinner(s, KTOP + 40)
      y = s.text('Waiting for the approval request…', y + 10, { bold: true, anchor: 'middle' })
      s.text('This takes a few seconds. Keep this screen open.', y + 10, { size: 16, color: MUTED, anchor: 'middle', lineHeight: 22 })
      s.secondaryButton('Cancel', KBOTTOM)
    },
    omits: { tabBar: ABOVE, primary: 'the plan gives this state only "Cancel"; "Try again" comes after 60 s (next frame).' },
    notes: ['After "Continue" on Keyring 07: the runner\'s HCP grant request goes to the VTA, which sends the consent request; when it arrives, Approve (Keyring 08) opens.', '"Cancel" grants nothing.'],
  },
  {
    file: 'ky-04-e1w-didnt-arrive.svg',
    title: 'PROPOSED drawing · E1: the approval request didn\'t arrive (control room §6.3; the plan\'s words)',
    draw: (s) => {
      s.header('Invite an agent')
      s.errorNotice("The approval request didn't arrive.", KTOP, 'Check that the agent\'s machine is online and still shows the code, then try again.')
      const y = s.primaryButton('Try again', KBOTTOM - 60)
      s.secondaryButton('Cancel', y + 12)
    },
    omits: { tabBar: ABOVE },
    notes: ['After 60 s with no consent request. "Try again" sends the code again; "Cancel" grants nothing.', 'Drawn as an error notice: PROPOSED; the plan gives the words, not the component.'],
  },
  {
    file: 'ky-05-gap-e2-declined.svg',
    title: 'PROPOSED drawing · E2 (gap): after "Decline" (control room §6.1 Flow E; PROPOSED words)',
    draw: (s) => {
      s.header('Control room')
      const y = band(s, 'Declined. Nothing was granted.', KTOP)
      agentsList(s, y + 4)
    },
    omits: { tabBar: ABOVE, primary: 'a list; rows open the agent\'s page.' },
    notes: ['The plan says what "Decline" does (nothing granted; the runner\'s code prints "Declined") but not what Keyring shows next. PROPOSED: back on the agents list with the message "Declined. Nothing was granted.", kept until dismissed like §6.3\'s Results.'],
  },
  {
    file: 'ky-06-e5-agent-page-invited.svg',
    title: 'PROPOSED drawing · E5: an invited agent\'s page, for a maintainer (control room §6.1, §6.3; the plan\'s words)',
    draw: (s) => {
      s.header('agent-9')
      let y = s.heading('7.18 People room', KTOP)
      y = s.text('Paused', y + 6, { bold: true, color: MUTED }) + 14
      y = fact(s, 'Where', "Ana's machine 2", y)
      y = fact(s, 'Last push', '40 min ago', y)
      s.text('May: steps 7.18–7.20 · No merging · Until 2 Apr 2030', y + 4, { size: 16, bold: true, lineHeight: 22 })
      const b = s.primaryButton('Resume', KBOTTOM - 96)
      destructive(s, 'Revoke', b + 36)
    },
    omits: { tabBar: ABOVE },
    notes: ['Keyring 04 is "to redraw" without Stop and Reassign. agent-9 is paused, so its button is "Resume"; "Revoke", apart from it and destructive, shows to maintainers only.', 'The "Where" and "Last push" labels follow our proposed page (proposed 05): PROPOSED.'],
  },
  {
    file: 'ky-07-e5-revoke-invited.svg',
    title: 'PROPOSED drawing · E5: Revoke an invited agent (control room §6.3; the plan\'s words)',
    draw: (s) => {
      s.header('agent-9')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Revoke agent-9?', y)
        yy = sh.body('It stops now and cannot start again. Its step is freed.', yy + 6)
        yy = sh.body('Its permission ends.', yy + 6) + 20
        yy = destructive(sh, 'Revoke', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE, primary: 'the main action is destructive, drawn in the error colour.' },
    notes: ['For an invited agent §6.3 adds "Its permission ends." (our proposed 08 lacks it). "Revoke" asks for the app\'s step-up; the HCP grant is revoked as well and a signed revoke-agent sent.'],
  },
  {
    file: 'ky-08-e5-revoked.svg',
    title: 'PROPOSED drawing · E5: the agent\'s page after revoking (control room §6.3; the plan\'s words)',
    draw: (s) => {
      s.header('agent-9')
      let y = s.heading('7.18 People room', KTOP)
      y = s.text('Revoked', y + 6, { bold: true, color: ERROR }) + 14
      y = fact(s, 'Where', "Ana's machine 2", y)
      fact(s, 'Last push', '40 min ago', y)
    },
    omits: { tabBar: ABOVE, primary: 'a revoked agent has nothing left to do (§6.3 lists no action for it).' },
    notes: ['§6.3: "a revoked one \'Revoked\'". The agents list shows only running agents, so after this page the agent leaves the list.', 'The red word and the labels are PROPOSED.'],
  },
  {
    file: 'ky-09-gap-c1-locked-push.svg',
    title: 'PROPOSED drawing · C1 (gap): an urgent alert on a locked phone, from Keyring (control room §7.26; PROPOSED words)',
    draw: (s) => {
      s.parts.push(`<rect x="20" y="20" width="360" height="780" fill="#1E2229"/>`)
      s.text('9:41', 110, { size: 64, color: '#FFFFFF', anchor: 'middle', lineHeight: 70 })
      s.text('Monday 1 April', 196, { size: 16, color: '#D8DCE4', anchor: 'middle' })
      s.parts.push(`<rect x="${CONTENT_X}" y="250" width="${CONTENT_W}" height="104" rx="18" fill="#F2F2F2" fill-opacity="0.95"/>`, `<rect x="${CONTENT_X + 14}" y="264" width="22" height="22" rx="6" fill="${INK}"/>`)
      s.text('Keyring', 264, { size: 13, bold: true, x: CONTENT_X + 44, width: 120 })
      s.text('now', 264, { size: 12, color: MUTED, x: KRIGHT - 40, width: 30 })
      s.text('An urgent item is waiting in Keyring.', 296, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 21 })
    },
    omits: { title: 'the phone\'s lock screen, not a Keyring screen.', tabBar: 'the lock screen.', primary: 'a notification; tapping it opens Keyring after unlocking.' },
    notes: ['US-48\'s "generic text while the phone is locked": §6.0\'s line "An urgent item is waiting in Keyring.", naming no plan, step or person.', 'Decided (D25 10): tapping it opens the agent\'s page when the alert concerns one agent (agent-3\'s question: kx-14), else the agents list with "Details are on the board" and a link (ky-10).'],
  },
  {
    file: 'ky-10-c1-locked-alert-landing.svg',
    title: 'PROPOSED drawing · C1: after tapping the locked-phone alert, for an item that is not one agent\'s (control room §7.26, D25 10; the plan\'s words)',
    draw: (s) => {
      s.header('Control room')
      let y = band(s, 'Details are on the board', KTOP) - 8
      y = s.text('Open on the board', y, { size: 16, bold: true, color: tok('color.primary') as string }) + 18
      agentsList(s, y)
    },
    omits: { tabBar: ABOVE, primary: 'a list; the link opens the board on the item.' },
    notes: ['Decided (D25 10): an urgent alert that is not about one agent (here PR #57\'s security read, which is board-only) opens the agents list with "Details are on the board" and a link to the item on the board.', 'The link\'s words "Open on the board" (§6.3\'s, from the question card) and the band\'s style are PROPOSED.'],
  },
]
export const WEB = out
export const KEYRING = KY
