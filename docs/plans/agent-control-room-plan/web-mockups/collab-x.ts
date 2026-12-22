// New board and Keyring frames for agent-control-room-plan.md, first set (flows A, F, H, J and the A-flow sign-in
// frames), drawn by UI-UX on 2026-12-22 and taken in with Alberto's decisions of that day (2026-12-22-al.md). Board
// frames use web-mockups.ts's own helpers; Keyring frames use the mockup kit. Nothing here writes a file: web-mockups.ts
// and ../mockups/mockups.ts import WEB and KEYRING and write them under the names in collab-screens.ts.
import path from 'node:path'
import {
  A3, A5, A7, A9, type Agent, agentCard, alertCard, C, Canvas, DH, DW, esc, legend, M, MH, MONO, MW, option, phoneBottom,
  type Phase, PW, PX, RAIL, RAIL_ITEMS, RIGHT, round, TOP, tone, tw, wordmark, sheet, dimmedPlan, listRow, sectionHead,
  subHead, wrap, phoneSheet, desktopPlans,
} from './web-mockups.ts'
import { CONTENT_W, CONTENT_X, HEADER_BOTTOM, type Mockup, render, type Screen, textWidth, wrap as kwrap } from '../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../scripts/plans/mockup-kit/tokens.ts'

const P = (frame: string): string => `${frame} (control room §6.1; the plan's words)`

// =====================================================================================================================
// Web board
// =====================================================================================================================

/** desktopChrome with the live indicator's other states (§6.2 "Live indicator"). */
const chrome = (c: Canvas, active: string, o: { who?: string; notLive?: string } = {}): void => {
  const who = o.who ?? 'Ana'
  c.rect(0, 0, RAIL, DH, { fill: C.rail })
  c.line(RAIL, 0, RAIL, DH)
  wordmark(c, 28, 38)
  RAIL_ITEMS.forEach((item, i) => {
    const y = 76 + i * 40
    const on = item === active
    if (on) c.rect(12, y, RAIL - 24, 34, { r: 8, fill: C.accentSoft })
    c.text(item, 28, y + 22, { size: 14, weight: on ? 600 : 400, fill: on ? C.accent : C.ink })
  })
  c.rect(RAIL, 0, DW - RAIL, TOP, { fill: C.surface })
  c.line(RAIL, TOP, DW, TOP)
  c.add(round(DW - 40, TOP / 2, 14, `fill="${C.greySoft}"`))
  c.text(who.slice(0, 1), DW - 40, TOP / 2 + 5, { size: 13, weight: 600, fill: C.muted, anchor: 'middle' })
  c.text(who, DW - 64, TOP / 2 + 5, { size: 14, anchor: 'end' })
  const end = DW - 64 - tw(who, 14) - 36
  if (o.notLive) {
    const x = end - tw(o.notLive, 13, 600)
    c.add(round(x - 10, TOP / 2, 4.5, `fill="${C.grey}"`))
    c.text(o.notLive, x, TOP / 2 + 5, { size: 13, weight: 600, fill: C.muted })
  } else {
    const x = end - tw('Live', 13, 600)
    c.add(round(x - 10, TOP / 2, 4.5, `fill="${C.green}"`))
    c.text('Live', x, TOP / 2 + 5, { size: 13, weight: 600, fill: C.green })
  }
}

interface Tier { t: string; m: number; n: number; fc: string; dl: string; st: string; note?: string }
interface GRow { indent: number; label: string; count: string; frac: number; open?: boolean; dots: Phase[]; state?: string; stateTone?: string }
interface PlanOpts {
  file: string; title: string; desc: string; name: string; chipText: string; maintainer?: boolean
  banner?: { text: string; button?: string; tone: 'amber' | 'accent' }
  tiers: Tier[]; rows: GRow[]; graphW?: number
  velocity?: { label: string; rate: string; deadline?: string; forecast?: string }
  agentsTitle?: string; agents?: Agent[]; agentsDraw?: (c: Canvas, x: number, y: number, w: number) => void
  notLive?: string; asOf?: string; who?: string
}

/** A plan page in web 02's layout, with the states the plan names for its header, graph and live indicator. */
const planPage = (o: PlanOpts): string => {
  const c = new Canvas(o.file)
  const grey = !!o.notLive
  chrome(c, 'Plans', { notLive: o.notLive, who: o.who })
  c.text(o.name, PX, TOP + 44, { size: 24, weight: 650 })
  let cx = c.chip(o.chipText, PX + tw(o.name, 24, 650) + 16, TOP + 26, 'grey')
  if (o.asOf) c.text(o.asOf, cx + 14, TOP + 41, { size: 12, weight: 600, fill: C.muted })
  if (o.maintainer ?? true) {
    let bx = RIGHT - c.btnW('Set deadlines')
    c.button('Set deadlines', bx, TOP + 20, { disabled: grey })
    bx -= c.btnW('Pause plan') + 10
    c.button('Pause plan', bx, TOP + 20, { disabled: grey })
  }
  let sy = TOP + 70
  if (o.banner) {
    const fill = o.banner.tone === 'amber' ? C.amberSoft : C.accentSoft
    const fg = o.banner.tone === 'amber' ? C.amber : C.accent
    c.rect(PX, sy, PW, 48, { r: 10, fill, stroke: fg })
    c.fit(o.banner.text, PX + 18, sy + 29, PW - 36 - (o.banner.button ? c.btnW(o.banner.button) + 16 : 0), { size: 14, weight: 600, fill: fg })
    if (o.banner.button) c.button(o.banner.button, RIGHT - 12 - c.btnW(o.banner.button), sy + 8, { kind: 'primary' })
    sy += 64
  }
  const tW = (PW - (o.tiers.length - 1) * 16) / o.tiers.length
  o.tiers.forEach((t, i) => {
    const x = PX + i * (tW + 16)
    c.card(x, sy, tW, 132)
    c.text(t.t, x + 16, sy + 26, { size: 15, weight: 700 })
    c.text(`${t.m} of ${t.n} steps`, x + 46, sy + 26, { size: 13, fill: C.muted })
    if (t.st) c.chip(t.st, x + tW - 16 - c.chipW(t.st), sy + 10, tone(t.st))
    c.bar(x + 16, sy + 38, tW - 32, t.m / t.n, grey ? C.grey : t.m === t.n ? C.green : C.accent)
    if (t.fc) c.fit(t.fc, x + 16, sy + 66, tW - 32, { size: 12, fill: C.muted })
    c.text(t.dl, x + 16, sy + 86, { size: 12, weight: 600 })
    if (t.note) c.text(t.note, x + 16, sy + 106, { size: 12, weight: 600, fill: t.st === 'Built' ? C.green : C.amber, max: tW - 32, lh: 16 })
  })
  const gx = PX
  const gy = sy + 148
  const gw = o.graphW ?? 640
  const ROW = 34
  const gh = 58 + o.rows.length * ROW + 40
  c.card(gx, gy, gw, gh)
  let x = gx + 16
  x = c.button('Fold all', x, gy + 14, { h: 28, size: 12 }) + 8
  x = c.button('Open all', x, gy + 14, { h: 28, size: 12 }) + 8
  c.button('Critical path only', x, gy + 14, { h: 28, size: 12 })
  let ry = gy + 58
  const step = gw > 700
  for (const r of o.rows) {
    const ix = gx + 18 + r.indent * 22
    c.line(gx + 1, ry, gx + gw - 1, ry)
    const mid = ry + ROW / 2
    if (r.indent < 2) c.chevron(ix + 4, mid, r.open ? 'down' : 'right')
    else c.chevron(ix + 4, mid, 'right', C.faint)
    c.fit(r.label, ix + 18, mid + 5, (step ? 245 : 280) - (ix + 18 - gx), { size: 13, weight: r.indent === 0 ? 700 : r.indent === 1 ? 600 : 400 })
    if (r.state) c.fit(r.state, gx + 250, mid + 5, gw - 250 - 166, { size: 12, weight: 600, fill: r.stateTone ?? C.ink })
    const countX = step ? gx + gw - 150 : gx + 300
    c.text(r.count, countX, mid + 5, { size: 12, fill: C.muted })
    c.bar(countX + 44, mid - 3, step ? 50 : 140, r.frac, grey ? C.grey : r.frac === 1 ? C.green : C.accent)
    r.dots.forEach((d, i) => c.dot(gx + gw - 26 - i * 16, mid, d, grey, 5))
    ry += ROW
  }
  c.line(gx + 1, ry, gx + gw - 1, ry)
  legend(c, gx + 18, ry + 26)
  if (o.velocity) {
    const vy0 = gy + gh + 16
    const vh0 = DH - 24 - vy0
    c.card(gx, vy0, gw, vh0)
    c.text('Velocity', gx + 16, vy0 + 26, { size: 14, weight: 650 })
    c.text(o.velocity.label, gx + 28 + tw('Velocity', 14, 650), vy0 + 26, { size: 12, weight: 600, fill: C.muted })
    const vx = gx + 16
    const vy = vy0 + 44
    const vw = 280
    const vh = vh0 - 60
    c.line(vx, vy + vh, vx + vw, vy + vh)
    c.add(`<polyline points="${[0, 1, 1, 2, 3, 3, 4].map((v, i) => `${vx + i * (vw * 0.6 / 6)},${vy + vh - (v / 6) * vh}`).join(' ')}" fill="none" stroke="${C.accent}" stroke-width="2"/>`)
    c.add(`<polyline points="${vx + vw * 0.6},${vy + vh - (4 / 6) * vh} ${vx + vw * 0.9},${vy}" fill="none" stroke="${C.accent}" stroke-width="1.5" stroke-dasharray="4 4"/>`)
    if (o.velocity.deadline) {
      c.line(vx + vw * 0.9, vy - 4, vx + vw * 0.9, vy + vh, C.amber, 'stroke-width="1.5"')
      c.text(o.velocity.deadline, vx + vw * 0.9 - 6, vy + 8, { size: 10, fill: C.amber, anchor: 'end' })
    }
    let ty = c.text(o.velocity.rate, vx + vw + 28, vy + 16, { size: 13, max: gw - vw - 76, fill: C.muted, lh: 19 })
    if (o.velocity.forecast) c.text(o.velocity.forecast, vx + vw + 28, ty + 28, { size: 13, weight: 600, max: gw - vw - 76, lh: 19 })
  }
  const ax = gx + gw + 24
  const aw = RIGHT - ax
  c.text(o.agentsTitle ?? 'Agents on this plan', ax, gy + 18, { size: 15, weight: 650 })
  if (o.agentsDraw) o.agentsDraw(c, ax, gy + 32, aw)
  else {
    let ay = gy + 32
    for (const a of o.agents ?? []) ay = agentCard(c, a, ax, ay, aw, { grey }) + 12
  }
  return c.svg(DW, DH, o.title, o.desc)
}

const EX_TIERS: Tier[] = [
  { t: 'P0', m: 5, n: 5, fc: '', dl: 'Deadline 20 Mar 2030', st: 'Built', note: 'P0 built: demo due' },
  { t: 'P1', m: 5, n: 9, fc: 'Forecast 8 Apr, likely by 15 Apr', dl: 'Deadline 15 Apr 2030', st: 'On track', note: 'Moved 1 time · First set 1 Apr 2030 · +10 working days' },
  { t: 'P2', m: 0, n: 7, fc: 'Forecast 20 May, likely by 3 Jun', dl: 'No deadline', st: 'No deadline' },
]
const EX_ROWS: GRow[] = [
  { indent: 0, label: 'P0', count: '5 of 5', frac: 1, dots: [] },
  { indent: 0, label: 'P1', count: '5 of 9', frac: 5 / 9, open: true, dots: ['waiting', 'fixing'] },
  { indent: 1, label: 'rooms', count: '1 of 3', frac: 1 / 3, dots: ['waiting'] },
  { indent: 1, label: 'controls', count: '1 of 3', frac: 1 / 3, dots: ['fixing'] },
  { indent: 1, label: 'board', count: '3 of 3', frac: 1, dots: [] },
  { indent: 0, label: 'P2', count: '0 of 7', frac: 0, dots: ['paused'] },
]
const EX_VEL = { label: 'P1 burn-up · 5 of 9 steps merged', rate: '0.8 steps merged per working day over the last 10 working days', deadline: 'Deadline 15 Apr 2030' }

/** The graph opened to steps (A3): P1 → its three areas → their steps, as §6.0 now gives them (rooms 7.6, 7.7, 7.11; controls 7.8–7.10; board 7.12–7.14). */
const stepRows = (o: { s78?: string; s78Tone?: string; s711?: string; s711Tone?: string } = {}): GRow[] => [
  { indent: 0, label: 'P0', count: '5 of 5', frac: 1, dots: [] },
  { indent: 0, label: 'P1', count: '5 of 9', frac: 5 / 9, open: true, dots: ['waiting', 'fixing'] },
  { indent: 1, label: 'rooms', count: '1 of 3', frac: 1 / 3, open: true, dots: ['waiting'] },
  { indent: 2, label: '7.6 Room port', count: '0 of 1', frac: 0, dots: ['waiting'], state: 'Waiting for a person', stateTone: C.amber },
  { indent: 2, label: '7.7 Signed requests', count: '1 of 1', frac: 1, dots: [], state: 'Merged', stateTone: C.green },
  { indent: 2, label: '7.11 Verifiers', count: '0 of 1', frac: 0, dots: [], state: o.s711 ?? 'Ready', stateTone: o.s711Tone },
  { indent: 1, label: 'controls', count: '1 of 3', frac: 1 / 3, open: true, dots: ['fixing'] },
  { indent: 2, label: '7.8 Dispatcher', count: '0 of 1', frac: 0, dots: ['fixing'], state: o.s78 ?? 'Checks red (round 1 of 2)', stateTone: o.s78Tone ?? C.red },
  { indent: 2, label: '7.9 Sandbox', count: '1 of 1', frac: 1, dots: [], state: 'Merged', stateTone: C.green },
  { indent: 2, label: '7.10 Pause and stop', count: '0 of 1', frac: 0, dots: [], state: 'Ready' },
  { indent: 1, label: 'board', count: '3 of 3', frac: 1, dots: [] },
  { indent: 0, label: 'P2', count: '0 of 7', frac: 0, dots: ['paused'] },
]

/** A pseudo QR code: three finder squares and a fixed module pattern (a picture of a code, not a real one). */
const qr = (c: Canvas, x: number, y: number, size: number, dim = false): void => {
  const n = 25
  const m = size / n
  const fill = dim ? '#C9CED6' : C.ink
  c.rect(x - 10, y - 10, size + 20, size + 20, { r: 8, fill: C.surface, stroke: C.line })
  let seed = 7
  const rnd = (): number => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  const finder = (i: number, j: number): boolean => (i < 8 && j < 8) || (i < 8 && j > n - 9) || (i > n - 9 && j < 8)
  const cells: string[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!finder(i, j) && rnd() > 0.55) cells.push(`M${(x + j * m).toFixed(1)} ${(y + i * m).toFixed(1)}h${m.toFixed(1)}v${m.toFixed(1)}h-${m.toFixed(1)}z`)
  c.add(`<path d="${cells.join('')}" fill="${fill}"/>`)
  for (const [i, j] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    c.rect(x + j * m, y + i * m, 7 * m, 7 * m, { fill })
    c.rect(x + (j + 1) * m, y + (i + 1) * m, 5 * m, 5 * m, { fill: C.surface })
    c.rect(x + (j + 2) * m, y + (i + 2) * m, 3 * m, 3 * m, { fill })
  }
}

/** A start-page card (web 11's style), centred at cx. Returns nothing; `body` draws below the wordmark and line. */
const startCard = (c: Canvas, x: number, y: number, w: number, h: number, body: (y: number) => void): void => {
  c.card(x, y, w, h)
  wordmark(c, x + w / 2, y + 58, 26, 'middle')
  c.text('Plans built with agents, and the people who steer them.', x + w / 2, y + 88, { size: 13, fill: C.muted, anchor: 'middle' })
  body(y + 110)
}

const web: [string, () => string][] = []
const W = (file: string, fn: () => string): void => { web.push([file, fn]) }

// ---- A0 (P1): the start page with Tessero Keyring first -------------------------------------------------------------
W('wx-01-a0-sign-in-keyring.svg', () => {
  const c = new Canvas('wx-01')
  const w = 460, h = 300, x = (DW - w) / 2, y = (DH - h) / 2
  startCard(c, x, y, w, h, (yy) => {
    c.button('Sign in with Tessero Keyring', x + 60, yy, { kind: 'primary', h: 44, size: 15, w: w - 120 })
    c.line(x + 60, yy + 80, x + w - 60, yy + 80)
    c.text('Other ways to sign in', x + w / 2, yy + 106, { size: 13, weight: 600, fill: C.muted, anchor: 'middle' })
    c.button('Sign in with GitHub', x + 60, yy + 122, { h: 40, size: 14, w: w - 120 })
  })
  return c.svg(DW, DH, P('A0, P1 start page'), 'The start page from P1: the wordmark Control room and its line, Sign in with Tessero Keyring first, then Other ways to sign in with Sign in with GitHub under it (§6.2 Sign-in). §6.2 names this drawing P1\'s start page.')
})

// ---- A0k: the code, the number, waiting --------------------------------------------------------------------------
const codeCard = (c: Canvas, x: number, y: number, w: number, status: string, o: { dim?: boolean; statusTone?: string; spinner?: boolean; otherWays?: boolean } = {}): void => {
  c.card(x, y, w, o.otherWays ? 590 : 500)
  wordmark(c, x + w / 2, y + 46, 22, 'middle')
  c.text('Sign in with Tessero Keyring', x + w / 2, y + 84, { size: 18, weight: 650, anchor: 'middle' })
  qr(c, x + w / 2 - 110, y + 112, 220, o.dim)
  c.text('Scan with Tessero Keyring', x + w / 2, y + 376, { size: 14, weight: 600, anchor: 'middle' })
  c.text('Type this number in Tessero Keyring: 47', x + w / 2, y + 412, { size: 14, anchor: 'middle' })
  if (o.spinner) {
    const sx = x + w / 2 - tw(status, 14, 600) / 2 - 18
    c.add(`<path d="M${sx} ${y + 452} a7 7 0 1 1 7 7" fill="none" stroke="${C.accent}" stroke-width="2.2" stroke-linecap="round"/>`)
  }
  c.text(status, x + w / 2 + (o.spinner ? 6 : 0), y + 457, { size: 14, weight: 600, fill: o.statusTone ?? C.muted, anchor: 'middle', max: w - 60 })
  if (o.otherWays) {
    c.line(x + 60, y + 492, x + w - 60, y + 492)
    c.text('Other ways to sign in', x + w / 2, y + 520, { size: 13, weight: 600, fill: C.muted, anchor: 'middle' })
    c.button('Sign in with GitHub', x + 60, y + 536, { h: 40, size: 14, w: w - 120 })
  }
}
W('wx-02-a0k-code.svg', () => {
  const c = new Canvas('wx-02')
  const w = 460
  codeCard(c, (DW - w) / 2, 130, w, 'Waiting for your phone…', { spinner: true, otherWays: true })
  return c.svg(DW, DH, P('A0k'), 'Sign in with Tessero Keyring: the QR code, Scan with Tessero Keyring, Type this number in Tessero Keyring: 47, and Waiting for your phone…, then Other ways to sign in under the code with Sign in with GitHub (§6.2 Sign-in; D27 decision 27, the same words and style as wr-27). The number 47 is an invented example; the number appears only in the plan\'s sentence (§6.0 gives no number).')
})
W('wx-03-a0k-scanned-approved.svg', () => {
  const c = new Canvas('wx-03')
  const w = 460
  codeCard(c, DW / 2 - w - 40, 170, w, 'Your phone scanned this code. Approve it there.', { dim: true, statusTone: C.ink })
  codeCard(c, DW / 2 + 40, 170, w, 'Approved on your phone. Signing in…', { dim: true, statusTone: C.green, spinner: true })
  c.line(DW / 2, 150, DW / 2, 750, C.faint, 'stroke-dasharray="6 5"')
  return c.svg(DW, DH, P('A0k, the next two states'), 'Left: after the phone scanned the code, Your phone scanned this code. Approve it there. Right: after the approval, Approved on your phone. Signing in… The dimmed code is the drawing\'s choice.')
})

// ---- A0kx: a sign-in that did not finish --------------------------------------------------------------------------
W('wx-04-a0kx-not-finished.svg', () => {
  const c = new Canvas('wx-04')
  const w = 400, h = 300, y = (DH - h) / 2
  const xs = [DW / 2 - 1.5 * w - 40, DW / 2 - w / 2, DW / 2 + w / 2 + 40]
  const states: [string, string | null][] = [
    ['This code has expired.', 'Try again'],
    ['Sign-in was declined on your phone.', 'Try again'],
    ["You're not on this control room's roster. Ask a maintainer to add you.", null],
  ]
  xs.forEach((x, i) => {
    startCard(c, x, y, w, h, (yy) => {
      const [msg, btn] = states[i]
      c.rect(x + 32, yy, w - 64, 62, { r: 8, fill: C.redSoft })
      c.text(msg, x + 48, yy + 26, { size: 13, weight: 600, fill: C.red, max: w - 96, lh: 18 })
      if (btn) c.button(btn, x + 60, yy + 82, { kind: 'primary', h: 44, size: 15, w: w - 120 })
      else c.text('Other ways to sign in', x + w / 2, yy + 104, { size: 13, weight: 600, fill: C.muted, anchor: 'middle' })
    })
    if (i) c.line(x - 20, y - 20, x - 20, y + h + 20, C.faint, 'stroke-dasharray="6 5"')
  })
  return c.svg(DW, DH, P('A0kx, three ways a sign-in does not finish'), 'This code has expired. with Try again; Sign-in was declined on your phone. with Try again; and You\'re not on this control room\'s roster. Ask a maintainer to add you. with Other ways to sign in under it (§6.2 Sign-in).')
})

// ---- A0s: Signed in on (More, phone) --------------------------------------------------------------------------------
const phoneTopX = (c: Canvas, title: string, live: boolean): void => {
  c.rect(0, 0, MW, 100, { fill: C.surface })
  c.text('9:41', 32, 34, { size: 15, weight: 600 })
  c.rect(MW - 46, 24, 24, 12, { r: 3, stroke: C.ink, sw: 1 })
  c.rect(MW - 44, 26, 18, 8, { r: 1.5, fill: C.ink })
  c.text(title, M, 84, { size: 26, weight: 700 })
  if (live) {
    const lx = MW - M - tw('Live', 13, 600)
    c.add(round(lx - 10, 79, 4.5, `fill="${C.green}"`))
    c.text('Live', lx, 84, { size: 13, weight: 600, fill: C.green })
  } else c.add(round(MW - M - 5, 79, 4.5, `fill="${C.grey}"`))
  c.line(0, 100, MW, 100)
}
const SESSIONS: [string, string, boolean][] = [
  ['Safari, iPhone', 'signed in 2 days ago · ends 6 Apr 2030', true],
  ['Chrome, Mac', 'signed in 3 days ago · ends 5 Apr 2030', false],
  ['Firefox, Linux laptop', 'signed in 6 days ago · ends 2 Apr 2030', false],
]
const moreWithSessions = (c: Canvas, o: { off?: boolean; drop?: number } = {}): void => {
  const w = MW - 2 * M
  let y = 112
  if (o.off) {
    c.rect(M, y, w, 64, { r: 10, fill: C.greySoft, stroke: C.line })
    c.add(round(M + 18, y + 22, 4.5, `fill="${C.grey}"`))
    c.text("You're offline.", M + 32, y + 27, { size: 13, weight: 600 })
    c.text('Actions are off until the board is live again.', M + 32, y + 47, { size: 13, fill: C.muted })
    y += 76
  }
  c.text('Signed in as Ana (maintainer)', M + 2, y + 20, { size: 14, fill: C.muted })
  y += 36
  const rows = ['Keyring', 'Runners', 'Notifications']
  c.card(M, y, w, rows.length * 52)
  rows.forEach((it, i) => {
    const ry = y + i * 52
    if (i) c.line(M + 16, ry, M + w - 16, ry)
    c.text(it, M + 18, ry + 32, { size: 16, weight: 500 })
    c.chevron(M + w - 26, ry + 26)
  })
  y += rows.length * 52 + 30
  c.text('Signed in on', M + 2, y, { size: 15, weight: 650 })
  y += 12
  const list = SESSIONS.filter((_, i) => i !== o.drop)
  c.card(M, y, w, list.length * 74)
  list.forEach(([dev, line, me], i) => {
    const ry = y + i * 74
    if (i) c.line(M + 16, ry, M + w - 16, ry)
    c.text(dev, M + 16, ry + 28, { size: 15, weight: 600 })
    if (me) c.chip('This device', M + 22 + tw(dev, 15, 600), ry + 12, 'accent', 11)
    c.fit(line, M + 16, ry + 52, w - 120, { size: 12, fill: C.muted })
    c.button('Sign out', M + w - 16 - c.btnW('Sign out'), ry + 18, { h: 36, disabled: o.off })
  })
  y += list.length * 74 + 16
  c.card(M, y, w, 52)
  c.text('Sign out', M + 18, y + 32, { size: 16, weight: 500, fill: o.off ? C.faint : C.red })
}
W('wx-05-a0s-signed-in-on.svg', () => {
  const c = new Canvas('wx-05')
  phoneTopX(c, 'More', true)
  moreWithSessions(c)
  phoneBottom(c, 'More')
  return c.svg(MW, MH, P('A0s, Signed in on (More, phone)'), 'More from P1: Signed in as Ana (maintainer); Keyring, Runners, Notifications; Signed in on with each of Ana\'s sessions as <browser>, <device> · signed in <age> ago · ends <date>, This device on the current one, and Sign out on each; the red Sign out row last. The browsers, devices and dates are invented examples (§6.0 has none).')
})
W('wx-06-gap-a0s-signed-out.svg', () => {
  const c = new Canvas('wx-06')
  const w = 460, h = 340, x = DW / 2 + 60, y = (DH - h) / 2
  // left: the phone's More after Sign out on Chrome, Mac (a toast); drawn as a phone-sized inset
  const px = DW / 2 - 60 - 390
  c.rect(px, 30, 390, 840, { r: 24, fill: C.surface, stroke: C.line })
  c.text('More, after "Sign out" on Chrome, Mac', px + 195, 22, { size: 12, fill: C.muted, anchor: 'middle' })
  const sub = new Canvas('wx-06-phone')
  phoneTopX(sub, 'More', true)
  moreWithSessions(sub, { drop: 1 })
  phoneBottom(sub, 'More')
  sub.rect(M, 690, MW - 2 * M, 48, { r: 10, fill: C.ink })
  sub.text('Signed out of Chrome, Mac.', M + 16, 720, { size: 14, weight: 600, fill: '#FFFFFF' })
  c.add(`<g transform="translate(${px} 30) scale(0.995)">`, ...sub.parts, '</g>')
  // right: the signed-out laptop's next page
  startCard(c, x, y, w, h, (yy) => {
    c.rect(x + 32, yy, w - 64, 44, { r: 8, fill: C.greySoft })
    c.text('Your session ended. Sign in again.', x + w / 2, yy + 27, { size: 13, weight: 600, anchor: 'middle' })
    c.button('Sign in with Tessero Keyring', x + 60, yy + 64, { kind: 'primary', h: 44, size: 15, w: w - 120 })
    c.text('Other ways to sign in', x + w / 2, yy + 140, { size: 13, weight: 600, fill: C.muted, anchor: 'middle' })
    c.button('Sign in with GitHub', x + 60, yy + 156, { h: 40, size: 14, w: w - 120 })
  })
  c.text('The Mac, on its next click', x + w / 2, y - 14, { size: 12, fill: C.muted, anchor: 'middle' })
  return c.svg(DW, DH, P('A0s: after Sign out, both sides'), 'Left: the phone\'s More after Sign out on another session: the row is gone and a toast says Signed out of Chrome, Mac. Right: the signed-out Mac\'s next click opens the start page with Your session ended. Sign in again. Both messages are the plan\'s (§6.2 Layout and Sign-in).')
})
W('wx-07-gap-a0s-offline.svg', () => {
  const c = new Canvas('wx-07')
  phoneTopX(c, 'More', false)
  moreWithSessions(c, { off: true })
  phoneBottom(c, 'More')
  return c.svg(MW, MH, P('A0s offline'), 'Signed in on while the device is offline: You\'re offline. and Actions are off until the board is live again. (the plan\'s words), with each session\'s Sign out and the red Sign out off. Like any request, Sign out is off while the board is not live (§6.2 Layout).')
})

// ---- A1w ----------------------------------------------------------------------------------------------------------
W('wx-08-a1w-offline-phone.svg', () => {
  const c = new Canvas('wx-08')
  phoneTopX(c, 'Now', false)
  const w = MW - 2 * M
  let y = 112
  c.rect(M, y, w, 66, { r: 10, fill: C.greySoft, stroke: C.line })
  c.add(round(M + 18, y + 22, 4.5, `fill="${C.grey}"`))
  c.text("You're offline.", M + 32, y + 27, { size: 13, weight: 600 })
  c.text('Actions are off until the board is live again.', M + 32, y + 48, { size: 13, fill: C.muted })
  y += 66 + 12
  c.text('as of 09:31', MW - M, y + 12, { size: 12, weight: 600, fill: C.muted, anchor: 'end' })
  sectionHead(c, 'Urgent', M, y + 18, 'red')
  y += 34
  y = alertCard(c, { subject: 'Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?', why: "On P1's critical path.", rec: 'Recommendation: keep it for now and remove it in P2', buttons: [['Accept assumption', 'primary'], ['Hold step', 'secondary']], owner: 'Ana has it · 20 min', meta: '25 min · Example plan · P1', tone: 'red' }, M, y, w, { size: 15, btnH: 44, stack: true, disabled: true }) + 20
  sectionHead(c, 'Agents', M, y + 18, 'grey')
  y += 32
  for (const a of [A5, A3]) y = agentCard(c, a, M, y, w, { buttons: false, grey: true }) + 10
  phoneBottom(c, 'Now')
  return c.svg(MW, MH, P('A1w, the device offline'), 'Now on a phone with no network: You\'re offline. Actions are off until the board is live again. The data marked as of 09:31; the 7.6 card with its request buttons off and Open on; agent cards Last seen 09:31: <phase>. Plan words; layout as web 10.')
})
W('wx-09-a1w-desktop-plan.svg', () => planPage({
  file: 'wx-09', title: P('A1w on a plan page, desktop'),
  desc: 'Example plan while the control room is not answering: the top bar reads The control room isn\'t answering since 09:31. Your runners keep working; nothing new starts. with a grey dot; the page stays open, marked as of 09:31; Pause plan, Set deadlines and every agent button are off; agent cards read Last seen 09:31: <phase>; the live dots are grey. Plan words.',
  name: 'Example plan', chipText: 'Rooms: stand-in', asOf: 'as of 09:31', notLive: "The control room isn't answering since 09:31. Your runners keep working; nothing new starts.",
  tiers: EX_TIERS, rows: EX_ROWS, velocity: EX_VEL, agents: [A3, A5, A9],
}))

// ---- A5: Plans on a phone ------------------------------------------------------------------------------------------
W('wx-10-a5-phone-plans.svg', () => {
  const c = new Canvas('wx-10')
  phoneTopX(c, 'Plans', true)
  const w = MW - 2 * M
  const plans = [
    { name: 'Another example plan', head: 'P0 at risk: forecast 3 Apr vs deadline 5 Apr (likely by 10 Apr)', ht: C.amber, tiers: [['P0', 4, 6, 'At risk'], ['P1', 0, 8, 'No deadline']] as [string, number, number, string][], need: '2 need a person', working: '1 agent working' },
    { name: 'Example plan', head: 'P1 on track: forecast 8 Apr, likely by 15 Apr, deadline 15 Apr', ht: C.green, tiers: [['P0', 5, 5, 'Built'], ['P1', 5, 9, 'On track'], ['P2', 0, 7, 'No deadline']] as [string, number, number, string][], need: '3 need a person', working: '2 agents working' },
    { name: 'Third example plan', head: 'Planning gate pending · Investigator pass queued', ht: C.muted, tiers: [['P0', 0, 5, 'No deadline']] as [string, number, number, string][], need: '1 needs a person', working: 'No agents working' },
  ]
  let y = 114
  for (const p of plans) {
    const h = 20 + 26 + wrap(p.head, w - 32, 13, 600).length * 18 + p.tiers.length * 40 + 40
    c.card(M, y, w, h)
    c.fit(p.name, M + 16, y + 30, w - 32, { size: 16, weight: 650 })
    let yy = c.text(p.head, M + 16, y + 52, { size: 13, weight: 600, fill: p.ht, max: w - 32, lh: 18 }) + 14
    for (const [t, m, n, st] of p.tiers) {
      c.text(t, M + 16, yy + 12, { size: 12, weight: 700 })
      c.text(`${m} of ${n} steps`, M + 42, yy + 12, { size: 12, fill: C.muted })
      c.chip(st, M + w - 16 - c.chipW(st, 11), yy, tone(st), 11)
      c.bar(M + 16, yy + 22, w - 32, m / n, m === n ? C.green : C.accent, 5)
      yy += 40
    }
    c.text(p.need, M + 16, yy + 14, { size: 13, weight: 600, fill: C.accent })
    c.text(p.working, M + w - 16, yy + 14, { size: 13, fill: C.muted, anchor: 'end' })
    y += h + 12
  }
  phoneBottom(c, 'Plans')
  return c.svg(MW, MH, P('A5, Plans on a phone'), 'Plans at 390 px: the three plan cards in urgency order, each with its headline, a bar per tier with <merged> of <total> steps and the status chip, <n> need a person and <n> agents working; nothing wider than the screen. Plan words; the compact card leaves the deadline and trend lines to the plan page (§6.2 Plans).')
})
W('wx-11-gap-a5-phone-plan-tree.svg', () => {
  const c = new Canvas('wx-11')
  phoneTopX(c, 'Example plan', true)
  const w = MW - 2 * M
  let y = 112
  c.chip('Rooms: stand-in', M, y, 'grey')
  y += 40
  const rows: [number, string, string, string, Phase[]][] = [
    [0, 'P0', '5 of 5', '', []], [0, 'P1', '5 of 9', '', ['waiting', 'fixing']], [1, 'rooms', '1 of 3', '', ['waiting']],
    [2, '7.6 Room port', '', 'Waiting for a person', ['waiting']], [2, '7.7 Signed requests', '', 'Merged', []], [2, '7.11 Verifiers', '', 'Ready', []],
    [1, 'controls', '1 of 3', '', ['fixing']], [2, '7.8 Dispatcher', '', 'Checks red (round 1 of 2)', ['fixing']], [2, '7.9 Sandbox', '', 'Merged', []],
    [2, '7.10 Pause and stop', '', 'Ready', []], [1, 'board', '3 of 3', '', []], [0, 'P2', '0 of 7', '', ['paused']],
  ]
  c.card(M, y, w, rows.length * 50 + 8)
  rows.forEach(([ind, label, count, state, dots], i) => {
    const ry = y + 4 + i * 50
    if (i) c.line(M + 12, ry, M + w - 12, ry)
    const ix = M + 14 + ind * 18
    c.chevron(ix + 4, ry + 25, ind < 2 && (label === 'P1' || label === 'rooms' || label === 'controls') ? 'down' : 'right', ind === 2 ? C.faint : C.muted)
    if (state) {
      c.fit(label, ix + 18, ry + 21, w - (ix - M) - 70, { size: 14 })
      c.fit(state, ix + 18, ry + 39, w - (ix - M) - 70, { size: 12, weight: 600, fill: state === 'Merged' ? C.green : state.startsWith('Checks') ? C.red : state.startsWith('Waiting') ? C.amber : C.ink })
    } else {
      c.text(label, ix + 18, ry + 30, { size: 14, weight: ind === 0 ? 700 : 600 })
      c.text(count, M + w - 90, ry + 30, { size: 12, fill: C.muted, anchor: 'end' })
    }
    dots.forEach((d, k) => c.dot(M + w - 24 - k * 16, ry + 25, d, false, 5))
  })
  phoneBottom(c, 'Plans')
  return c.svg(MW, MH, P('the plan graph on a phone'), '§6.2 says the graph is "the same tree as a list" on a phone; this is that list. Example plan: P1 open to rooms and controls and their steps, each row 50 px with its state in words and its live dots. The tiers strip and velocity sit below (not shown). Steps, titles and areas are §6.0\'s; the row layout is the drawing\'s.')
})

// ---- A3, A3r, A3s, A1v, A2c, A4 ---------------------------------------------------------------------------------
const AGENTS_NARROW = [A3, A5, A9]
W('wx-12-a3-graph-steps.svg', () => planPage({
  file: 'wx-12', title: P('A3, the graph opened to steps'),
  desc: 'Example plan with P1 open to its areas rooms and controls, and those to their steps: 7.6 Room port Waiting for a person, 7.7 Signed requests Merged, 7.11 Verifiers Ready; 7.8 Dispatcher Checks red (round 1 of 2), 7.9 Sandbox Merged, 7.10 Pause and stop Ready; each row with <merged> of <total>, a bar and live dots. 7.7 Signed requests and 7.9 Sandbox, which steps are in which area, and one PR per step are §6.0\'s.',
  name: 'Example plan', chipText: 'Rooms: stand-in', tiers: EX_TIERS, rows: stepRows(), graphW: 800, agents: AGENTS_NARROW,
}))
W('wx-13-a3r-restacked.svg', () => planPage({
  file: 'wx-13', title: P('A3r, a restacked step'),
  desc: 'The same graph a moment after a lower PR merged: 7.8 Dispatcher reads Restacked on feat/example-plan at 9f8e7d6. The sha and the choice of 7.8 are invented examples (§6.0 has no restacked step).',
  name: 'Example plan', chipText: 'Rooms: stand-in', tiers: EX_TIERS, rows: stepRows({ s78: 'Restacked on feat/example-plan at 9f8e7d6', s78Tone: C.accent }), graphW: 800, agents: AGENTS_NARROW,
}))
W('wx-14-a3s-graph-changed.svg', () => planPage({
  file: 'wx-14', title: P('A3s, the graph changed after sign-off'),
  desc: 'Example plan for a maintainer: the banner The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again. with Sign off plan (a developer sees the banner without the button). Plan words.',
  name: 'Example plan', chipText: 'Rooms: stand-in', banner: { text: 'The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again.', button: 'Sign off plan', tone: 'amber' },
  tiers: EX_TIERS, rows: EX_ROWS, velocity: EX_VEL, agents: [A3, A5],
}))
W('wx-15-a1v-vtc-sealed.svg', () => planPage({
  file: 'wx-15', title: P('A1v, a plan on VTC rooms'),
  desc: 'Example plan after it was switched to VTC rooms: the header chip reads Rooms: VTC, sealed; everything else is as on the stand-in. Plan words.',
  name: 'Example plan', chipText: 'Rooms: VTC, sealed', tiers: EX_TIERS, rows: EX_ROWS, velocity: EX_VEL, agents: [A3, A5, A9],
}))
W('wx-16-a2c-refused-change.svg', () => planPage({
  file: 'wx-16', title: P('A2c, a refused change'),
  desc: 'Example plan: agent-5\'s card says Not pushed: c4d5e6f changes .claude/settings.json, which agents may not change; the 7.11 step row says Waiting for a maintainer\'s read: changes CLAUDE.md. Plan words; the sha, agent-5 and 7.11 are invented examples (§6.0 has none).',
  name: 'Example plan', chipText: 'Rooms: stand-in', tiers: EX_TIERS, graphW: 800,
  rows: stepRows({ s711: "Waiting for a maintainer's read: changes CLAUDE.md", s711Tone: C.amber }),
  agentsDraw: (c, x, y, w) => {
    let yy = agentCard(c, A3, x, y, w, { buttons: false, brief: true }) + 12
    const probe = new Canvas('probe')
    const end = agentCard(probe, { ...A5, extra: undefined, detail: undefined }, x, yy, w, { buttons: false })
    c.card(x, yy, w, end - yy + 76)
    const at = c.parts.length
    yy = agentCard(c, { ...A5, extra: undefined, detail: undefined }, x, yy, w, { buttons: false })
    c.parts.splice(at, 2)
    c.rect(x + 12, yy - 6, w - 24, 64, { r: 8, fill: C.redSoft })
    c.text('Not pushed: c4d5e6f changes .claude/settings.json, which agents may not change', x + 22, yy + 14, { size: 12, weight: 600, fill: C.red, max: w - 44, lh: 16 })
  },
}))
W('wx-17-a4-p0-forecast.svg', () => planPage({
  file: 'wx-17', title: P('A4 in P0: the projection at the current pace'),
  desc: 'Another example plan as P0 shows it: each tier reads Forecast <date> at the current pace with No deadline; Velocity shows P0 burn-up · 4 of 6 steps merged, the steps-per-day line and Forecast 3 Apr at the current pace, with no deadline line. The P0-era line (0.6 steps merged per working day, Forecast 3 Apr and 24 Apr at the current pace) is §6.0\'s.',
  name: 'Another example plan', chipText: 'Rooms: stand-in', maintainer: false,
  tiers: [
    { t: 'P0', m: 4, n: 6, fc: 'Forecast 3 Apr at the current pace', dl: 'No deadline', st: 'No deadline' },
    { t: 'P1', m: 0, n: 8, fc: 'Forecast 24 Apr at the current pace', dl: 'No deadline', st: 'No deadline' },
  ],
  rows: [{ indent: 0, label: 'P0', count: '4 of 6', frac: 4 / 6, dots: ['writing'] }, { indent: 0, label: 'P1', count: '0 of 8', frac: 0, dots: [] }],
  velocity: { label: 'P0 burn-up · 4 of 6 steps merged', rate: '0.6 steps merged per working day over the last 10 working days', forecast: 'Forecast 3 Apr at the current pace' },
  agents: [A7],
}))

// ---- A2d: not merged, unsigned commit; and the unknown-push alert --------------------------------------------------
W('wx-18-a2d-not-signed.svg', () => {
  const c = new Canvas('wx-18')
  chrome(c, 'Plans')
  dimmedPlan(c)
  const sx = sheet(c, '7.8 Dispatcher', 620)
  c.chip('Checks red (round 1 of 2)', sx + 32, 70, 'red')
  const ev: [string, string][] = [
    ['Claimed by agent-5 (Ana) 08:20', 'claim'], ['Writing code 08:20–09:10 (50 min)', 'writing'],
    ['Pushed a1b2c3d, 4 files, 09:28', 'push'], ['Checks red (round 1 of 2) 09:33: unit tests', 'red'],
    ['Applying fixes since 09:34 (6 min)', 'fixing'],
    ['Not merged: e9f0a1b is not signed by a runner that worked on this step', 'gate'],
  ]
  c.text('Timeline', sx + 32, 130, { size: 14, weight: 650 })
  c.text('Newest last.', sx + 32 + tw('Timeline', 14, 650) + 12, 130, { size: 12, fill: C.muted })
  let y = 166
  const lx = sx + 44
  const ys: number[] = []
  for (const [t, k] of ev) { ys.push(y); y = c.text(t, lx + 26, y + 5, { size: 14, max: 510, lh: 20, weight: k === 'gate' ? 650 : 500 }) + 36 }
  c.parts.splice(c.parts.length - ev.length, 0, `<line x1="${lx}" y1="${ys[0]}" x2="${lx}" y2="${ys[ys.length - 1]}" stroke="${C.line}" stroke-width="2"/>`)
  ev.forEach(([, k], i) => {
    const cy = ys[i]
    if (k === 'claim') c.add(round(lx, cy, 6, `fill="${C.surface}" stroke="${C.accent}" stroke-width="2"`))
    else if (k === 'push') c.add(round(lx, cy, 6, `fill="${C.accent}"`))
    else if (k === 'red') c.rect(lx - 6, cy - 6, 12, 12, { r: 2, fill: C.red })
    else if (k === 'gate') c.add(`<path d="M${lx - 6} ${cy - 6} l12 12 M${lx + 6} ${cy - 6} l-12 12" stroke="${C.ink}" stroke-width="2"/>`)
    else c.dot(lx, cy, k as Phase, false, 6)
  })
  return c.svg(DW, DH, P('A2d, not merged: a commit no runner of the step signed'), 'The 7.8 step drawer (web 13, shortened) ending with the gate\'s reason word for word: Not merged: e9f0a1b is not signed by a runner that worked on this step. The sha e9f0a1b is an invented example. The timeline has no line for the push itself: the plan gives no words for a push the runner did not report.')
})
W('wx-19-unknown-push-alert.svg', () => {
  const c = new Canvas('wx-19')
  phoneTopX(c, 'Now', true)
  const w = MW - 2 * M
  let y = 116
  sectionHead(c, 'Urgent', M, y + 18, 'red')
  y += 46
  subHead(c, 'Yours', M, y)
  const UP = { subject: 'wip/another-example-plan/7.3 got a push the control room did not make (f1e2d3c).', why: 'Nothing merges from it until a maintainer has looked.', buttons: [['Hold step', 'primary'], ['Open step', 'secondary']] as [string, 'primary' | 'secondary'][], ownerTake: true, tone: 'red' as const }
  y = alertCard(c, { ...UP, meta: 'just now · Another example plan · P0' }, M, y + 8, w, { size: 15, btnH: 44, stack: true }) + 34
  // annotation: the same alert 15 minutes later, on a maintainer's Now (D25 8)
  c.rect(M - 6, y - 22, w + 12, 300, { r: 10, stroke: C.faint, dash: '5 4' })
  c.text("Annotation: Dana's Now, 15 min later, nobody has taken it", M + 4, y - 4, { size: 11, weight: 600, fill: C.faint })
  subHead(c, 'Yours', M, y + 20)
  alertCard(c, { ...UP, meta: '15 min · Another example plan · P0' }, M, y + 28, w, { size: 13, btnH: 36 })
  phoneBottom(c, 'Now')
  return c.svg(MW, MH, P('the unknown-push alert (US-50), to the step\'s developer first'), 'Ben\'s Now (he is the developer of agent-7\'s step 7.3): Urgent, Yours: wip/another-example-plan/7.3 got a push the control room did not make (f1e2d3c). Nothing merges from it until a maintainer has looked. Hold step first, Open step, Open; I\'ll take it. In a dashed annotation, the same alert on the Now of Dana, the second maintainer (§6.0), 15 min later when nobody has taken it. Who gets it and when is §3.14\'s (D25 8: the step\'s developer first, the maintainers after 15 minutes). §6.5 words; the branch, sha, ages and the choice of 7.3 are invented examples.')
})

// ---- A2 job: the investigator pass -----------------------------------------------------------------------------
W('wx-20-a2-investigator-pass.svg', () => planPage({
  file: 'wx-20', title: P('A2, the investigator pass as a job'),
  desc: 'Third example plan before its gate: "Agents on this plan" (No agents working), and beside it the panel "Jobs on this plan" with the job Investigator pass running on Ben\'s machine 1 and its live activity (Reading for 4 min), then, in a dashed inset that is an annotation, its two ends: Findings: PR #<n>, or Nothing to do. The panel and its end words are §6.2\'s (Jobs on this plan; D25 4, and the third ending Failed: <reason> of wr-19), as is its place beside the agents; the PR number 61 and the card\'s lines are invented examples.',
  name: 'Third example plan', chipText: 'Rooms: stand-in',
  tiers: [{ t: 'P0', m: 0, n: 5, fc: 'Planning gate pending · Investigator pass queued', dl: 'No deadline', st: 'No deadline' }],
  rows: [{ indent: 0, label: 'P0', count: '0 of 5', frac: 0, dots: ['waiting'] }], graphW: 540,
  agentsDraw: (c, ax, y0, aw) => {
    c.text('No agents working', ax, y0 + 18, { size: 13, fill: C.muted })
    // "Jobs on this plan" beside the agents (§6.2): its own column, its title on the agents title's line
    const x = ax + 194
    const w = aw - 194
    c.text('Jobs on this plan', x, y0 - 14, { size: 15, weight: 650 })
    const y = y0
    const job = (yy: number, lines: [string, number, string][], dot?: Phase): number => {
      const h = 22 + lines.length * 22 + 10
      c.card(x, yy, w, h)
      lines.forEach(([t, wgt, fill], i) => {
        if (i === 2 && dot) c.dot(x + 21, yy + 26 + i * 22 - 5, dot)
        c.fit(t, x + (i === 2 && dot ? 34 : 16), yy + 26 + i * 22, w - 50, { size: i ? 13 : 14, weight: wgt, fill })
      })
      return yy + h
    }
    let yy = job(y, [['Investigator pass', 650, C.ink], ["Ben's machine 1", 400, C.ink], ['Reading for 4 min', 600, C.ink], ['Branch wip/third-example-plan/job-investigate-1', 400, C.muted]], 'writing')
    yy += 30
    c.rect(x - 8, yy - 18, w + 16, 220, { r: 10, stroke: C.faint, dash: '5 4' })
    c.text('Later: how the job ends', x, yy - 4, { size: 12, fill: C.muted })
    yy = job(yy + 8, [['Investigator pass', 650, C.ink], ['Findings: PR #61', 600, C.accent]]) + 12
    job(yy, [['Investigator pass', 650, C.ink], ['Nothing to do', 600, C.muted]])
  },
}))

// ---- A1e: SSH key not on the roster yet -----------------------------------------------------------------------
W('wx-21-a1e-ssh-key-ask.svg', () => {
  const c = new Canvas('wx-21')
  chrome(c, 'Now', { who: 'Cara' })
  c.text('Now', PX, TOP + 44, { size: 24, weight: 650 })
  const w = 760, y0 = TOP + 76
  c.card(PX, y0, w, 376)
  c.text('Get set up', PX + 24, y0 + 38, { size: 18, weight: 650 })
  let y = y0 + 76
  c.tick(PX + 36, y, true); c.text('Signed in', PX + 58, y + 5, { size: 15, fill: C.muted }); y += 44
  c.tick(PX + 36, y, false); c.text('Your SSH key is on the roster', PX + 58, y + 5, { size: 15, weight: 600 })
  c.text('Ask a maintainer to add your SSH key:', PX + 58, y + 30, { size: 14, fill: C.muted })
  c.code('crctl roster add <your key>', PX + 58, y + 42); y += 100
  c.tick(PX + 36, y, false); c.text('Runner up', PX + 58, y + 5, { size: 15, weight: 600 }); c.code('crctl runner start', PX + 58, y + 16); y += 74
  c.tick(PX + 36, y, false); c.text('Caps set', PX + 58, y + 5, { size: 15, weight: 600 }); c.code('crctl caps set --agents 2 --five-hour 60% --weekly 50%', PX + 58, y + 16)
  return c.svg(DW, DH, P('A1e, before the SSH key is on the roster'), 'Now for Cara before a maintainer has added her SSH key: Get set up with Signed in ticked, Your SSH key is on the roster with Ask a maintainer to add your SSH key: crctl roster add <your key>, then Runner up and Caps set with their commands. Plan words (§6.2 First run); this state is the board side of H1d. Runner up ticks only after the machine\'s sandbox check passes (decided, D25 9; the failed check is wx-29).')
})

// ---- gaps on Runners, Agents, Plans, Now ----------------------------------------------------------------------
W('wx-22-gap-runners-dropped-log.svg', () => {
  const c = new Canvas('wx-22')
  chrome(c, 'Runners')
  c.text('Runners', PX, TOP + 44, { size: 24, weight: 650 })
  c.text('Capacity: 4 of 6 slots in use · 2 free', PX + 120, TOP + 44, { size: 14, fill: C.muted, weight: 600 })
  let y = TOP + 70
  const rows: [string, string, string, string?][] = [
    ["Ana's machine 1", '2 of 2 agents', '5-hour window 35% · week 22%'],
    ["Ana's machine 2", '1 of 2 agents', '5-hour window 35% · week 22%'],
    ["Ben's machine 1", '1 of 2 agents', '5-hour window 92% · week 40%', 'Dropped 3 records in 24 h'],
  ]
  c.card(PX, y, PW, rows.length * 52)
  rows.forEach(([n, cnt, use, drop], r) => {
    const ry = y + r * 52
    if (r) c.line(PX + 16, ry, PX + PW - 16, ry)
    c.text(n, PX + 20, ry + 32, { size: 14, weight: 650 })
    c.chip('Up', PX + 260, ry + 14, 'green')
    c.text(cnt, PX + 380, ry + 32, { size: 14 })
    c.text(use, PX + 540, ry + 32, { size: 14, fill: use.includes('92') ? C.amber : C.muted, weight: use.includes('92') ? 600 : 400 })
    if (drop) { c.text(drop, PX + 860, ry + 32, { size: 14, weight: 600, fill: C.accent }); c.line(PX + 860, ry + 35, PX + 860 + tw(drop, 14, 600), ry + 35, C.accent) }
  })
  y += rows.length * 52 + 28
  c.card(PX, y, PW, 250)
  c.text("Dropped records · Ben's machine 1", PX + 20, y + 32, { size: 16, weight: 650 })
  c.text('Nothing it wrote was used.', PX + 20, y + 56, { size: 13, fill: C.muted })
  const cols = ['At', 'Writer', 'Type', 'Key', 'Reason']
  const cx = [PX + 20, PX + 120, PX + 260, PX + 400, PX + 760]
  cols.forEach((h, i) => c.text(h, cx[i], y + 92, { size: 12, weight: 650, fill: C.muted }))
  const data = [
    ['09:22', 'agent-7', 'claim', 'claim/example-plan:build:7.10/1', 'may not write this type'],
    ['09:22', 'agent-7', 'claim', 'claim/example-plan:build:7.11/1', 'may not write this type'],
    ['08:05', 'runner:ben-1', 'activity', 'activity/agent-7', 'the proof does not verify'],
  ]
  data.forEach((d, r) => {
    const ry = y + 126 + r * 36
    c.line(PX + 16, ry - 22, PX + PW - 16, ry - 22)
    d.forEach((v, i) => c.text(v, cx[i], ry, { size: 13, family: i === 3 ? MONO : undefined }))
  })
  return c.svg(DW, DH, P('the drop log a runner row opens'), 'Runners with Ben\'s machine 1 showing Dropped 3 records in 24 h (plan words) and the log it opens, the bounded log of §3.3 with at, writer, type, key and reason per drop. The panel\'s title, its line and its column heads are §6.2\'s (Runners); the reason wording is the drawing\'s. Nothing dropped ever shows on the board itself (US-44).')
})
W('wx-23-gap-second-adapter.svg', () => {
  const c = new Canvas('wx-23')
  chrome(c, 'Agents')
  c.text('Agents', PX, TOP + 44, { size: 24, weight: 650 })
  c.toggle(PX + tw('Agents', 24, 650) + 20, TOP + 22, 'All')
  const groups: [string, Agent[]][] = [["Ana's machine 1", [A3, A5]], ["Ana's machine 2", [A9]], ["Ben's machine 1", [A7, { name: 'agent-11', where: "Ben's machine 1", step: '7.11 Verifiers', phase: 'Working for 5 min', dot: 'writing', push: 'Last push 3 min ago', lastSeen: '' }]]]
  const cw = (PW - 3 * 16) / 4
  let i = 0
  for (const [runner, agents] of groups) {
    c.text(runner, PX + i * (cw + 16), TOP + 84, { size: 13, weight: 650, fill: C.muted })
    if (runner.startsWith('Ben')) {
      let y = TOP + 96
      for (const a of agents) y = agentCard(c, a, PX + i * (cw + 16), y, cw) + 12
    } else for (const a of agents) { agentCard(c, a, PX + i * (cw + 16), TOP + 96, cw); i++ }
  }
  return c.svg(DW, DH, P('an agent of another make on the board (H3)'), 'Agents, All, with agent-11 on Ben\'s machine 1, an agent run by a second adapter that reports no phases, so its activity reads Working (§3.8: "or shows Working"). The same card as a Claude Code agent, with no tool label: a card does not name the agent\'s make (§6.2 Agent card). agent-11, its step and ages are invented examples.')
})
W('wx-24-gap-plans-empty.svg', () => {
  const c = new Canvas('wx-24')
  chrome(c, 'Plans')
  c.text('Plans', PX, TOP + 44, { size: 24, weight: 650 })
  c.card(PX, TOP + 76, 760, 110)
  c.text('No plans yet. A maintainer adds a plan with', PX + 24, TOP + 120, { size: 15 })
  c.code('crctl plan add <repo> <plan>', PX + 24, TOP + 136)
  return c.svg(DW, DH, P('A1, empty'), 'Plans with no plan added: No plans yet. A maintainer adds a plan with crctl plan add <repo> <plan>. Plan words (§6.2 Plans, Empty); not drawn upstream.')
})
W('wx-25-gap-a5-nothing-needs-you.svg', () => {
  const c = new Canvas('wx-25')
  phoneTopX(c, 'Now', true)
  const w = MW - 2 * M
  c.card(M, 116, w, 96)
  c.text('Nothing needs you right now.', M + 18, 152, { size: 16, weight: 600 })
  c.text('2 agents are working on 2 steps.', M + 18, 180, { size: 14, fill: C.muted })
  let y = 248
  sectionHead(c, 'Agents', M, y, 'grey')
  y += 14
  for (const a of [A5, A7]) y = agentCard(c, a, M, y, w, { buttons: false, brief: true }) + 10
  phoneBottom(c, 'Now')
  return c.svg(MW, MH, P('A5, empty'), 'Now on a phone when nothing needs the person: Nothing needs you right now. and <n> agents are working on <m> steps. (plan words), then Agents. The counts 2 and 2 and the agents shown are invented examples (§6.0 has items that need Ana).')
})


// ---- A1d: demo mode; Runners empty ----------------------------------------------------------------------------
W('wx-26-a1d-demo.svg', () => {
  // web 01 drawn again, moved down under the demo banner
  const inner = desktopPlans()
  const body = inner.split('\n').filter((l) => l.startsWith('  <') && !l.startsWith('  <title') && !l.startsWith('  <desc') && !l.startsWith('  <!--') && !l.startsWith('  <rect width='))
  const c = new Canvas('wx-26')
  c.add(...body.map((l) => l.trim()))
  c.rect(PX, 10, 640, 36, { r: 10, fill: C.amberSoft, stroke: C.amber })
  c.text('Demo: invented data', PX + 320, 33, { size: 14, weight: 650, fill: C.amber, anchor: 'middle' })
  return c.svg(DW, DH, P('A1d, Plans in demo mode'), 'Plans from crctl demo: the banner Demo: invented data above the plans (plan words), over web 01\'s plans. The banner sits in the top bar, so it is on every page (§6.2 A plan, §7.25); its tone and place are the drawing\'s.')
})
W('wx-27-gap-runners-empty.svg', () => {
  const c = new Canvas('wx-27')
  chrome(c, 'Runners', { who: 'Cara' })
  c.text('Runners', PX, TOP + 44, { size: 24, weight: 650 })
  c.card(PX, TOP + 76, 760, 110)
  c.text('No runners yet. Start one with', PX + 24, TOP + 120, { size: 15 })
  c.code('crctl runner start', PX + 24, TOP + 136)
  return c.svg(DW, DH, P('Runners, empty (H1 before)'), 'Runners before any machine registers: No runners yet. Start one with crctl runner start. Plan words (§6.2 Runners, Empty; Flow H); not drawn upstream. After crctl runner start the machine is listed here within 10 seconds (web 18).')
})

// ---- D25: the "Free" step row; a failed sandbox check on Now and on Runners -----------------------------------
W('wx-28-step-free.svg', () => planPage({
  file: 'wx-28', title: P('a freed step\'s row: "Free" (US-53)'),
  desc: 'Example plan after agent-9 was revoked from Keyring (kx-13): P2 open, and its step 7.18 People room reads Free, drawn exactly like Ready (ink, no live dot), above 7.19 Cloud take-in Blocked by 7.14 and 7.20 Open interface Ready. "Free" is a step-row state (§6.2 Graph), drawn like Ready. §6.0 gives P2 no areas, so the area row keeps the stand-in <area>; the 3-step count is an invented example.',
  name: 'Example plan', chipText: 'Rooms: stand-in', tiers: EX_TIERS, graphW: 800,
  rows: [
    { indent: 0, label: 'P0', count: '5 of 5', frac: 1, dots: [] },
    { indent: 0, label: 'P1', count: '5 of 9', frac: 5 / 9, dots: ['waiting', 'fixing'] },
    { indent: 0, label: 'P2', count: '0 of 7', frac: 0, open: true, dots: [] },
    { indent: 1, label: '<area>', count: '0 of 3', frac: 0, open: true, dots: [] },
    { indent: 2, label: '7.18 People room', count: '0 of 1', frac: 0, dots: [], state: 'Free' },
    { indent: 2, label: '7.19 Cloud take-in', count: '0 of 1', frac: 0, dots: [], state: 'Blocked by 7.14', stateTone: C.muted },
    { indent: 2, label: '7.20 Open interface', count: '0 of 1', frac: 0, dots: [], state: 'Ready' },
  ],
  agents: [A3, A5],
}))

const getSetUp = (c: Canvas): void => {
  const w = 760, y0 = TOP + 76
  c.card(PX, y0, w, 376)
  c.text('Get set up', PX + 24, y0 + 38, { size: 18, weight: 650 })
  let y = y0 + 76
  c.tick(PX + 36, y, true); c.text('Signed in', PX + 58, y + 5, { size: 15, fill: C.muted }); y += 44
  c.tick(PX + 36, y, true); c.text('Your SSH key is on the roster', PX + 58, y + 5, { size: 15, fill: C.muted }); y += 44
  c.tick(PX + 36, y, false); c.text('Runner up', PX + 58, y + 5, { size: 15, weight: 600 })
  c.rect(PX + 58, y + 18, 600, 34, { r: 8, fill: C.redSoft })
  c.text('Sandbox check failed: no agents start here', PX + 72, y + 40, { size: 14, weight: 600, fill: C.red })
  c.code('crctl runner check', PX + 58, y + 62); y += 120
  c.tick(PX + 36, y, false); c.text('Caps set', PX + 58, y + 5, { size: 15, weight: 600 }); c.code('crctl caps set --agents 2 --five-hour 60% --weekly 50%', PX + 58, y + 16)
}
W('wx-29-get-set-up-sandbox-failed.svg', () => {
  const c = new Canvas('wx-29')
  chrome(c, 'Now', { who: 'Cara' })
  c.text('Now', PX, TOP + 44, { size: 24, weight: 650 })
  getSetUp(c)
  return c.svg(DW, DH, P('Get set up after a failed sandbox check (US-46)'), 'Now for Cara after crctl runner start on a machine whose crctl runner check failed: Get set up with Signed in and Your SSH key is on the roster ticked; Runner up not ticked, with Sandbox check failed: no agents start here and crctl runner check; Caps set with its command. Decided (D25 9): the line, and that Runner up ticks only after the check passes, with crctl runner check (§6.4\'s command) as what completes the item (§6.2 First run). The red band is the drawing\'s.')
})
W('wx-30-runners-sandbox-failed.svg', () => {
  const c = new Canvas('wx-30')
  chrome(c, 'Runners', { who: 'Cara' })
  c.text('Runners', PX, TOP + 44, { size: 24, weight: 650 })
  c.text('Capacity: 4 of 6 slots in use · 2 free', PX + 120, TOP + 44, { size: 14, fill: C.muted, weight: 600 })
  const y = TOP + 70
  const rows: [string, string, 'green' | 'red', string, string][] = [
    ["Ana's machine 1", 'Up', 'green', '2 of 2 agents', '5-hour window 35% · week 22%'],
    ["Ana's machine 2", 'Up', 'green', '1 of 2 agents', '5-hour window 35% · week 22%'],
    ["Ben's machine 1", 'Up', 'green', '1 of 2 agents', '5-hour window 92% · week 40%'],
    ["Cara's machine 1", 'Sandbox check failed: no agents start here', 'red', '0 of 2 agents', ''],
  ]
  c.card(PX, y, PW, rows.length * 52)
  rows.forEach(([n, st, t, cnt, use], r) => {
    const ry = y + r * 52
    if (r) c.line(PX + 16, ry, PX + PW - 16, ry)
    c.text(n, PX + 20, ry + 32, { size: 14, weight: 650 })
    c.chip(st, PX + 200, ry + 14, t)
    c.text(cnt, PX + 560, ry + 32, { size: 14 })
    if (use) c.text(use, PX + 700, ry + 32, { size: 14, fill: use.includes('92') ? C.amber : C.muted, weight: use.includes('92') ? 600 : 400 })
  })
  return c.svg(DW, DH, P('Runners with a machine whose sandbox check failed (US-46)'), 'Runners for Cara: §6.0\'s three machines Up, and Cara\'s machine 1 with the state Sandbox check failed: no agents start here (decided, D25 9) and 0 of 2 agents. Cara\'s machine 1 and its cap are invented examples; leaving its slots out of the capacity line is the drawing\'s choice.')
})

// =====================================================================================================================
// Keyring
// =====================================================================================================================
const TOPK = HEADER_BOTTOM + 24
const BOTTOM = 800 - 34 - 64
const RK = CONTENT_X + CONTENT_W
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const ERROR = tok('color.error') as string
const ABOVE = "pushed above the tabs, like the plan's other screens of this flow (§6.3)."
const rule = (s: Screen, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RK}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }
const chev = (s: Screen, cy: number): void => { s.parts.push(`<path d="M${RK - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`) }
const fact = (s: Screen, label: string, value: string, y: number): number => s.text(value, s.label(label, y) + 2, { lineHeight: 24 }) + 10
const band = (s: Screen, text: string, y: number, color = MUTED, o: { button?: string; spinner?: boolean } = {}): number => {
  const lines = kwrap(text, CONTENT_W - 28, 16, true).length
  const h = Math.round(lines * 22 + 22) + (o.button || o.spinner ? 52 : 0)
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${color}" fill-opacity="0.10" stroke="${color}" stroke-width="1.5"/>`)
  const e = s.text(text, y + 11, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22, color: color === MUTED ? undefined : color, bold: true })
  if (o.button) {
    const bw = textWidth(o.button, 16, true) + 28
    s.parts.push(`<rect x="${CONTENT_X + 14}" y="${e + 8}" width="${bw}" height="36" rx="8" fill="none" stroke="${color}" stroke-width="1.5"/>`,
      `<text x="${CONTENT_X + 14 + bw / 2}" y="${e + 31}" font-size="16" font-weight="600" fill="${color}" text-anchor="middle">${esc(o.button)}</text>`)
  }
  if (o.spinner) s.parts.push(`<path d="M${CONTENT_X + 30} ${e + 18} a10 10 0 1 1 10 10" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`)
  return y + h + 16
}
const destructive = (s: Screen, label: string, y: number): number => {
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="48" rx="${tok('button.primary.radius')}" fill="${ERROR}"/>`,
    `<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + 30}" font-size="18" font-weight="600" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`)
  return y + 48
}
const agentRow = (s: Screen, name: string, step: string, where: string, word: string, y: number): number => {
  s.text(name, y, { bold: true, width: CONTENT_W - 120 })
  const ww = textWidth(word, 14, true)
  s.text(word, y + 2, { size: 14, bold: true, color: MUTED, x: RK - 24 - ww, width: ww + 4 })
  chev(s, y + 22)
  let yy = s.text(step, y + 26, { size: 16, width: CONTENT_W - 30 })
  yy = s.text(where, yy + 2, { size: 14, color: MUTED, width: CONTENT_W - 30 })
  rule(s, yy + 10)
  return yy + 22
}
/** §6.0's Keyring agents list (D25 1): the team's name, then "Yours" (the viewer's agents), then "Team". */
const TEAM = 'Example team'
const section = (s: Screen, label: string, y: number): number => s.text(label, y, { size: 14, bold: true, color: MUTED }) + 8
const LIST = (s: Screen, y: number): number => {
  y = s.text(TEAM, y, { size: 16, color: MUTED }) + 14
  y = section(s, 'Yours', y)
  y = agentRow(s, 'agent-3', '7.6 Room port', "Ana's machine 1 · last push 25 min ago", 'Waiting for you', y)
  y = agentRow(s, 'agent-5', '7.8 Dispatcher', "Ana's machine 1 · last push 12 min ago", 'Working', y)
  y = agentRow(s, 'agent-9', '7.18 People room', "Ana's machine 2 · last push 40 min ago", 'Paused', y)
  y = section(s, 'Team', y + 4)
  return agentRow(s, 'agent-7', '7.3 Sign-in', "Ben's machine 1 · last push 12 min ago", 'Working', y)
}
const page = (s: Screen, a: { step: string; word: string; doing?: string; where: string; push: string; extra?: string; wordColor?: string }, y = TOPK): number => {
  y = s.heading(a.step, y)
  y = s.text(a.word, y + 6, { bold: true, color: a.wordColor ?? MUTED }) + 14
  if (a.doing) y = fact(s, 'Doing', a.doing, y)
  y = fact(s, 'Where', a.where, y)
  y = fact(s, 'Last push', a.push, y)
  if (a.extra) y = s.text(a.extra, y + 2, { size: 14, color: MUTED }) + 10
  return y
}
const AG5 = { step: '7.8 Dispatcher', word: 'Working', doing: 'Applying fixes', where: "Ana's machine 1", push: '12 min ago' }
const AG9 = { step: '7.18 People room', word: 'Paused', where: "Ana's machine 2", push: '40 min ago', extra: 'May: steps 7.18–7.20 · No merging · Until 2 Apr 2030' }
const AG3 = { step: '7.6 Room port', word: 'Waiting for you', where: "Ana's machine 1", push: '25 min ago' }

const kr: Mockup[] = []
const K = (m: Mockup): void => { kr.push(m) }
const AI_ROWS = (s: Screen, y: number): number => {
  s.placeholder(y, [CONTENT_W * 0.55, CONTENT_W * 0.35]); rule(s, y + 48)
  s.placeholder(y + 62, [CONTENT_W * 0.6, CONTENT_W * 0.4]); rule(s, y + 110)
  return y + 124
}

K({
  file: 'kx-01-f0d-ai-agents-switch-off.svg', title: P('F0d effect: AI agents with the switch off'),
  draw: (s) => { s.header('AI agents'); AI_ROWS(s, TOPK) },
  omits: { tabBar: 'AI agents is pushed from My Agent; drawn without the tab bar like the plan\'s Control room screens.', primary: 'the existing AI agents screen; this plan adds nothing to it while the switch is off.' },
  notes: ['With the Developer switch off (the default) the existing AI agents list (grey bars: not this plan\'s) has no "Control room" row, and Keyring sends the service nothing (§3.20, US-30).'],
})
K({
  file: 'kx-02-f0d-ai-agents-row.svg', title: P('Control room row before connecting'),
  draw: (s) => {
    s.header('AI agents')
    let y = AI_ROWS(s, TOPK)
    y = s.layerRow('Control room', y, { muted: 'Connect to your team\'s control room' })
    chev(s, y - 34); rule(s, y + 4)
  },
  omits: { tabBar: 'AI agents is pushed from My Agent; drawn without the tab bar like the plan\'s Control room screens.', primary: 'a list; the new row opens Connect (F0).' },
  notes: ['With the switch on, the row "Control room" at the end of My Agent → AI agents, before connecting: "Connect to your team\'s control room" (§6.3). It appears without a restart (7.22).'],
})
K({
  file: 'kx-03-gap-ai-agents-row-connected.svg', title: P('Control room row after connecting'),
  draw: (s) => {
    s.header('AI agents')
    let y = AI_ROWS(s, TOPK)
    y = s.layerRow(TEAM, y, { muted: '4 agents' })
    chev(s, y - 34); rule(s, y + 4)
  },
  omits: { tabBar: 'AI agents is pushed from My Agent; drawn without the tab bar like the plan\'s Control room screens.', primary: 'a list; the row opens the agents list (F1).' },
  notes: ['After connecting the row shows the team\'s name and "<n> agents" (§6.3): "Example team" · "4 agents" (§6.0; the four running agents of the team, D25 1).', 'Decided (D25 2): the name is the `name` the service publishes in its DID document and in GET /agents; until it publishes one, the row shows the service\'s origin ("control.example.org").'],
})
K({
  file: 'kx-04-f1-agents-list-p1.svg', title: P('F1 from P1: the agents list with the decision row'),
  draw: (s) => {
    s.header('Control room')
    let y = LIST(s, TOPK) + 6
    y = s.layerRow('4 decisions to accept', y)
    chev(s, y - 22)
  },
  omits: { tabBar: ABOVE, primary: 'a list; each row opens its page, the decision row opens Keyring 12.' },
  notes: ['Decided (D25 1): the whole team\'s running agents, the viewer\'s own under "Yours", then "Team" (agent-7, Ben\'s). Rows in §6.0\'s words (7.8 "Dispatcher"; last pushes 25, 12, 40 and 12 min). Over the list the team\'s name, "Example team" (D25 2; the origin until a name is published); that line\'s place and the section labels\' style are the drawing\'s.', 'Under the list, "4 decisions to accept" (§6.0: it counts decisions) opens the batch (J4d).'],
})
K({
  file: 'kx-23-f1-agents-list-p0.svg', title: P('F1 in P0: the agents list, no decision row'),
  draw: (s) => {
    s.header('Control room')
    LIST(s, TOPK)
  },
  omits: { tabBar: ABOVE, primary: 'a list; each row opens the agent\'s page.' },
  notes: ['P0 (US-30): the whole team\'s running agents, the viewer\'s own under "Yours", then "Team" (D25 1), under the team\'s name (D25 2; the origin until a name is published). §6.0\'s Keyring list word for word. No decision row before P1 (kx-04 adds it). Replaces our earlier 04 and the first design\'s Keyring 02 for P0.'],
})
K({
  file: 'kx-05-f1-empty.svg', title: P('F1, empty'),
  draw: (s) => { s.header('Control room'); s.body('No agents are running.', TOPK) },
  omits: { tabBar: ABOVE, primary: 'an empty list has no action (§6.3).' },
  notes: ['F1\'s empty state, the plan\'s words (Flow F alternate states). Not drawn before.'],
})
K({
  file: 'kx-06-f1e-cant-reach.svg', title: P('F1e: can\'t reach, over the agents list'),
  draw: (s) => {
    s.header('Control room')
    const y = band(s, "Can't reach the control room. Last status 09:31.", TOPK, ERROR, { button: 'Try again' })
    LIST(s, y)
  },
  omits: { tabBar: ABOVE, primary: '"Try again" sits in the banner (§6.3).' },
  notes: ['Redraw of Keyring 10, which shows the banner over the old "Needs you" home. The banner above the last status, which stays readable (US-31).', 'The kit\'s InfoBox has no button, so the banner is drawn as a tinted band.'],
})
K({
  file: 'kx-07-gap-f1e-trying-again.svg', title: P('F1e while trying again'),
  draw: (s) => {
    s.header('Control room')
    const y = band(s, "Can't reach the control room. Last status 09:31.", TOPK, ERROR, { spinner: true })
    LIST(s, y)
  },
  omits: { tabBar: ABOVE, primary: 'none while it retries.' },
  notes: ['While "Try again" retries, the button is a spinner with no words, until an answer replaces the list or the banner comes back with its time (§6.3, Can\'t reach).'],
})
K({
  file: 'kx-08-f2-p1-agent5-maintainer.svg', title: P('F2 from P1: agent-5, a maintainer\'s view'),
  draw: (s) => {
    s.header('agent-5')
    page(s, AG5)
    const y = s.primaryButton('Pause', BOTTOM - 96)
    destructive(s, 'Revoke', y + 40)
  },
  omits: { tabBar: ABOVE },
  notes: ['From P1: "Pause" (no step-up) and, apart from it, for maintainers only, a red "Revoke" (§6.3). Step title "7.8 Dispatcher" and push age are §6.0\'s Keyring list words.'],
})
K({
  file: 'kx-24-f2-p0-agent5.svg', title: P('F2 in P0: agent-5, no buttons'),
  draw: (s) => {
    s.header('agent-5')
    page(s, AG5)
  },
  omits: { tabBar: ABOVE, primary: 'P0 has no buttons on this page (F2).' },
  notes: ['P0: agent-5 in §6.0\'s words ("7.8 Dispatcher", last push 12 min ago). F2 says "Doing: <phase in words>". The label-and-value layout is the drawing\'s. From P1, Pause and (maintainers) Revoke (kx-08). Replaces our earlier 05 and the first design\'s Keyring 04 for P0.'],
})
K({
  file: 'kx-09-f2-p1-agent9-paused.svg', title: P('F2 from P1: agent-9 paused'),
  draw: (s) => {
    s.header('agent-9')
    page(s, AG9)
    const y = s.primaryButton('Resume', BOTTOM - 96)
    destructive(s, 'Revoke', y + 40)
  },
  omits: { tabBar: ABOVE },
  notes: ['"Resume" in Pause\'s place while paused, with the step-up; "Revoke" for a maintainer. The "May: …" line is P2 (agent-9 is invited, §6.0).'],
})
K({
  file: 'kx-10-f2-p1-developer.svg', title: P('F2 from P1: a developer\'s view, no Revoke'),
  draw: (s) => {
    s.header('agent-7')
    page(s, { step: '7.3 Sign-in', word: 'Working', doing: 'Writing code', where: "Ben's machine 1", push: '12 min ago' })
    s.primaryButton('Pause', BOTTOM)
  },
  omits: { tabBar: ABOVE },
  notes: ['Ben (a developer) on his own agent-7: "Pause" only; "Revoke" is hidden from a developer (US-53; decided, D25 3: in Keyring a button a role cannot use is hidden). agent-7\'s data is §6.0\'s row.'],
})
K({
  file: 'kx-11-j1-received.svg', title: P('J1: Pause sent, "Received"'),
  draw: (s) => {
    s.header('agent-5')
    page(s, AG5)
    const yy = BOTTOM - 96 + 10
    s.parts.push(`<circle cx="${CONTENT_X + 14}" cy="${yy + 14}" r="12" fill="${tok('button.primary.fill')}"/><path d="M${CONTENT_X + 8} ${yy + 14} l4 4 l8 -9" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>`)
    s.text('Received', yy + 2, { bold: true, x: CONTENT_X + 36 })
  },
  omits: { tabBar: ABOVE, primary: 'the request is sent; "Received" stands in place of the buttons until the runner answers.' },
  notes: ['On confirming "Pause" the sheet closes and agent-5\'s page shows "Received" in place of its buttons until the runner answers (§6.3, Pause), within 1 s of "Pause" (US-53). The tick beside it is the drawing\'s.'],
})
K({
  file: 'kx-12-j1-pausing.svg', title: P('J1: agent-5 pausing'),
  draw: (s) => {
    s.header('agent-5')
    page(s, { ...AG5, word: 'Pausing after its current change' })
  },
  omits: { tabBar: ABOVE, primary: 'no action while it pauses; Resume comes once it is Paused.' },
  notes: ['Within 10 s of "Received" the page shows "Pausing after its current change", then "Paused" (US-53). Drawn without "Pause" meanwhile: the drawing\'s choice.'],
})
K({
  file: 'kx-13-j3-revoked.svg', title: P('J3 after: agent-9 revoked'),
  draw: (s) => { s.header('agent-9'); page(s, { ...AG9, word: 'Revoked', wordColor: ERROR, extra: undefined }) },
  omits: { tabBar: ABOVE, primary: 'a revoked agent has no action; its runner will not start it again.' },
  notes: ['§6.3 (Agent): a revoked one reads "Revoked", in red, and stays on the agents list as "Revoked" until the next refresh drops it. Its step shows "Free" on the board. The red is the kit\'s error colour.'],
})
K({
  file: 'kx-14-j4-question-plan-words.svg', title: P('J4 in §6.0\'s words'),
  draw: (s) => {
    s.header('agent-3')
    let y = page(s, AG3)
    y = s.text('agent-3 asks:', y + 4, { bold: true })
    y = s.body('Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?', y + 6) + 8
    y = s.body('Its recommendation: keep it for now and remove it in P2', y, MUTED) + 6
    s.label('Example plan · 25 min', y)
    const b = s.primaryButton('Accept assumption', BOTTOM - 112)
    const b2 = s.secondaryButton('Not now', b + 10)
    s.tertiaryButton('Open on the board', b2 + 4)
  },
  omits: { tabBar: ABOVE },
  notes: ['Our 09-question-card.svg used an invented recommendation and no "<plan> · <age>" line; this redraw uses §6.0 and §6.3 word for word.'],
})
K({
  file: 'kx-15-j4-developer-only-maintainer.svg', title: P('J4: a question only a maintainer may answer, for a developer'),
  draw: (s) => {
    s.header('agent-3')
    let y = page(s, AG3)
    y = s.text('agent-3 asks:', y + 4, { bold: true })
    y = s.body('Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?', y + 6) + 8
    y = s.body('Its recommendation: keep it for now and remove it in P2', y, MUTED) + 12
    band(s, 'Only a maintainer can accept this.', y)
    s.primaryButton('Open on the board', BOTTOM)
  },
  omits: { tabBar: ABOVE },
  notes: ['Ben (a developer) sees "Only a maintainer can accept this." with "Open on the board", and no "Accept assumption" (§3.20, US-54; hidden, as D25 3 decides for Keyring). "Open on the board" is then the primary action (§6.3, A question).'],
})
K({
  file: 'kx-16-j4-accepted.svg', title: P('J4 after: Accepted'),
  draw: (s) => {
    s.header('agent-3')
    const y = band(s, 'Accepted. agent-3 carries on.', TOPK)
    page(s, { ...AG3, word: 'Working' }, y)
  },
  omits: { tabBar: ABOVE, primary: 'the result message is kept until dismissed; no action.' },
  notes: ['After the step-up and a signed accept-assumption: "Accepted. agent-3 carries on." (§6.3 Results), kept until dismissed. When the page turns to "Working" is the drawing\'s timing.'],
})
const result = (file: string, title: string, head: string, a: typeof AG5, msg: string, err: boolean, note: string): void => K({
  file, title: P(title),
  draw: (s) => {
    s.header(head)
    const y = err ? s.errorNotice(msg, TOPK) + 16 : band(s, msg, TOPK)
    page(s, a, y)
  },
  omits: { tabBar: ABOVE, primary: 'a result message, kept until dismissed; nothing changed.' },
  notes: [note],
})
result('kx-17-j5-cancelled.svg', 'J5: step-up cancelled', 'agent-9', AG9, 'Cancelled. Nothing was sent.', false, 'The step-up for Resume was cancelled: "Cancelled. Nothing was sent." (§6.3 Results; D27 decision 10), kept until dismissed.')
result('kx-18-j5-expired.svg', 'J5: expired', 'agent-9', AG9, 'Expired: the request took too long to arrive. Try again.', true, 'The VTA did not answer within 30 s (Flow J). Drawn as an error notice (the drawing\'s style).')
result('kx-19-j5-already-done.svg', 'J5: already done', 'agent-9', { ...AG9, word: 'Working' }, 'Already done by Ben 1 min ago: Resume', false, 'Someone else acted first. The person, age and action are invented values in the plan\'s template.')
result('kx-20-j5-not-allowed.svg', 'J5: not allowed', 'agent-9', AG9, 'Not allowed: only a maintainer can revoke an agent', true, 'Shown "if the service refuses one" (7.23). Decided (D25 3): Keyring hides the buttons a role cannot use, so this message stays only for a person whose role changed after the page loaded.')
K({
  file: 'kx-21-gap-board-sign-in-approve.svg', title: P('approving the board sign-in in Tessero Keyring (US-56)'),
  draw: (s) => {
    s.header(undefined, { placeholder: '<sign-in title>', assumed: 'the title of the existing sign-in screen (SignIn.tsx) is not in either plan.' })
    let y = s.label('First sign-in to control.example.org', TOPK)
    y = s.heading('Control room', y + 4) + 6
    y = s.body('Signs you in on this browser until 8 Apr 2030, 09:40.', y) + 20
    y = s.label('<the typed number, as today>', y)
    ;[0, 1].forEach((i) => s.parts.push(`<rect x="${CONTENT_X + i * 60}" y="${y + 6}" width="48" height="56" rx="8" fill="none" stroke="${MUTED}" stroke-width="1.5"/>`))
    s.primaryButton('<approve>', BOTTOM, { assumed: 'the approve button of the existing sign-in screen; its label is not in either plan.' })
  },
  omits: { tabBar: 'the sign-in screen is pushed over the tabs (existing screen).' },
  notes: ['The phone side is agent-connect-plan step 7.32 ("to draw, no mockup yet"); its words: "First sign-in to <origin>" and "Signs you in on this browser until <date, time>." (7 days ahead). The site name and layout are the drawing\'s.'],
})

K({
  file: 'kx-22-gap-j4d-accepted.svg', title: P('after "Accept 4 decisions"'),
  draw: (s) => {
    s.header('Control room')
    const y = band(s, '4 decisions accepted.', TOPK)
    LIST(s, y)
  },
  omits: { tabBar: ABOVE, primary: 'a list; the result message is kept until dismissed.' },
  notes: ['§6.3 Results: after "Accept <n> decisions", back on the agents list, the decision row gone, "4 decisions accepted." kept until dismissed.'],
})

export const WEB = web
export const KEYRING = kr
