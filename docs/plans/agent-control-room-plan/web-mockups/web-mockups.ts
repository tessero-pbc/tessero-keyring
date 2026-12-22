// The board's web mockups for agent-control-room-plan.md (§6.0 data, §6.2 screens, §6.5 alert copy, Flows A to I
// of §6.1). The board is its own web app, so these are drawn in its own plain style, not Keyring's theme. Every
// visible string is copied from §6.0, §6.1, §6.2 or §6.5 of the plan; `<…>` stand-ins mark what the plan does not
// define. All data is §6.0's invented example set: Ana (the viewer unless a screen says otherwise) and Ben; agent-3,
// agent-5, agent-7 and agent-9; three example plans; "now" is Monday 1 Apr 2030, 09:40.
//
// SVG 1.1 presentation attributes only: no <style>, scripts, foreignObject or external references.
// Regenerate the SVGs, then the contact sheet:
//   node --experimental-strip-types docs/plans/agent-control-room-plan/web-mockups/web-mockups.ts
//   node --experimental-strip-types docs/plans/agent-control-room-plan/web-mockups/sheet.ts
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// ---- palette: neutral, one accent, status colours that always come with words ----
export const C = {
  page: '#F5F6F8',
  surface: '#FFFFFF',
  rail: '#FBFBFC',
  line: '#E3E6EA',
  ink: '#1D2330',
  muted: '#5F6B7A',
  faint: '#98A2B3',
  accent: '#3B5BDB',
  accentSoft: '#EDF1FD',
  red: '#C0352B',
  redSoft: '#FCECEA',
  amber: '#A35F00',
  amberSoft: '#FFF3DD',
  green: '#1E7A46',
  greenSoft: '#E5F4EA',
  grey: '#8A94A3',
  greySoft: '#EEF0F3',
  scrim: '#1D2330',
  agent: '#5B3FB8',
  agentSoft: '#EFEAFB',
  code: '#F1F3F6',
}
export const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
export const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace'

// Phase groups (§6.2): writing blue round dot; testing violet square; fixing orange triangle; waiting grey ring;
// paused hollow (drawn with a pause mark). Shape as well as colour, so no state is told by colour alone.
export type Phase = 'writing' | 'testing' | 'fixing' | 'waiting' | 'paused'
export const PHASE_COLOUR: Record<Phase, string> = { writing: '#2F6FEB', testing: '#7C4DDB', fixing: '#E0761B', waiting: '#8A94A3', paused: '#5F6B7A' }

export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A conservative width for system-ui text (wide fonts such as DejaVu Sans included). */
export const tw = (s: string, size: number, weight = 400): number => {
  let w = 0
  for (const ch of s) {
    if (/[ il.,'’|!:;·]/.test(ch)) w += 0.3
    else if (/[mwMW]/.test(ch)) w += 0.88
    else if (/[A-Z0-9#%~+−→]/.test(ch)) w += 0.68
    else w += 0.56
  }
  return w * size * (weight >= 600 ? 1.06 : 1)
}

/** Lines of `s` wrapped to `max` px. */
export const wrap = (s: string, max: number, size: number, weight = 400): string[] => {
  const out: string[] = []
  let line = ''
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && tw(next, size, weight) > max) {
      out.push(line)
      line = word
    } else line = next
  }
  if (line) out.push(line)
  return out
}

export interface TextOpts { size?: number; weight?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; max?: number; family?: string; lh?: number }
export type Tone = 'red' | 'amber' | 'green' | 'grey' | 'accent'
export type Kind = 'primary' | 'secondary' | 'danger' | 'quiet'

/** An SVG ellipse with equal radii: the board's dots, avatars and rings. */
export const round = (cx: number, cy: number, r: number, attrs: string): string => `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r}" ${attrs}/>`

export class Canvas {
  parts: string[] = []
  readonly file: string
  constructor(file: string) { this.file = file }
  add(...p: string[]): void { this.parts.push(...p) }

  /** Text at baseline y. With `max`, wraps; returns the baseline of the last line. Throws if a line cannot fit. */
  text(s: string, x: number, y: number, o: TextOpts = {}): number {
    const size = o.size ?? 14
    const weight = o.weight ?? 400
    const lines = o.max ? wrap(s, o.max, size, weight) : [s]
    if (o.max) for (const l of lines) if (tw(l, size, weight) > o.max * 1.02) throw new Error(`${this.file}: "${l}" does not fit ${o.max}px`)
    const lh = o.lh ?? Math.round(size * 1.4)
    const attrs = `font-size="${size}"${weight !== 400 ? ` font-weight="${weight}"` : ''} fill="${o.fill ?? C.ink}"${o.anchor && o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : ''}${o.family ? ` font-family="${o.family}"` : ''}`
    this.add(`<text ${attrs}>${lines.map((l, i) => `<tspan x="${x}" ${i === 0 ? `y="${y}"` : `dy="${lh}"`}>${esc(l)}</tspan>`).join('')}</text>`)
    return y + (lines.length - 1) * lh
  }

  /** Text that must fit `max` on one line. */
  fit(s: string, x: number, y: number, max: number, o: TextOpts = {}): void {
    if (tw(s, o.size ?? 14, o.weight ?? 400) > max) throw new Error(`${this.file}: "${s}" is wider than ${max}px`)
    this.text(s, x, y, o)
  }

  line(x1: number, y1: number, x2: number, y2: number, stroke = C.line, extra = ''): void {
    this.add(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}"${extra ? ` ${extra}` : ''}/>`)
  }

  rect(x: number, y: number, w: number, h: number, o: { r?: number; fill?: string; stroke?: string; sw?: number; opacity?: number; dash?: string } = {}): void {
    this.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}"${o.r ? ` rx="${o.r}"` : ''} fill="${o.fill ?? 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : ''}${o.opacity !== undefined ? ` opacity="${o.opacity}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`)
  }

  card(x: number, y: number, w: number, h: number, o: { fill?: string; stroke?: string; left?: string } = {}): void {
    this.rect(x, y + 1, w, h, { r: 10, fill: '#000000', opacity: 0.04 })
    this.rect(x, y, w, h, { r: 10, fill: o.fill ?? C.surface, stroke: o.stroke ?? C.line })
    if (o.left) this.rect(x + 1, y + 8, 4, h - 16, { r: 2, fill: o.left })
  }

  /** A button; returns its right edge. */
  button(label: string, x: number, y: number, o: { kind?: Kind; h?: number; size?: number; disabled?: boolean; w?: number } = {}): number {
    const kind = o.kind ?? 'secondary'
    const h = o.h ?? 32
    const size = o.size ?? 13
    const w = o.w ?? Math.ceil(tw(label, size, 600) + 28)
    const dis = o.disabled
    const fill = dis ? C.greySoft : kind === 'primary' ? C.accent : kind === 'danger' ? C.red : C.surface
    const stroke = dis ? C.line : kind === 'secondary' ? '#C9CED6' : kind === 'quiet' ? 'none' : fill
    const fg = dis ? C.faint : kind === 'primary' || kind === 'danger' ? '#FFFFFF' : kind === 'quiet' ? C.accent : C.ink
    this.rect(x, y, w, h, { r: 8, fill, stroke: stroke === 'none' ? undefined : stroke })
    this.text(label, x + w / 2, y + h / 2 + size * 0.36, { size, weight: 600, fill: fg, anchor: 'middle' })
    return x + w
  }

  btnW(label: string, size = 13): number { return Math.ceil(tw(label, size, 600) + 28) }

  /** A status chip: a dot and the words. Returns its right edge. */
  chip(label: string, x: number, y: number, t: Tone, size = 12): number {
    const fg = { red: C.red, amber: C.amber, green: C.green, grey: C.muted, accent: C.accent }[t]
    const bg = { red: C.redSoft, amber: C.amberSoft, green: C.greenSoft, grey: C.greySoft, accent: C.accentSoft }[t]
    const w = Math.ceil(tw(label, size, 600) + 30)
    const h = size + 12
    this.rect(x, y, w, h, { r: h / 2, fill: bg })
    this.add(round(x + 11, y + h / 2, 3.5, `fill="${fg}"`))
    this.text(label, x + 20, y + h / 2 + size * 0.36, { size, weight: 600, fill: fg })
    return x + w
  }

  chipW(label: string, size = 12): number { return Math.ceil(tw(label, size, 600) + 30) }

  /** An outlined filter chip (plan filters, toggles). Returns its right edge. */
  pill(label: string, x: number, y: number, on: boolean, o: { h?: number; size?: number } = {}): number {
    const size = o.size ?? 13
    const h = o.h ?? 28
    const w = Math.ceil(tw(label, size, on ? 600 : 400) + 24)
    this.rect(x, y, w, h, { r: h / 2, fill: on ? C.accentSoft : C.surface, stroke: on ? C.accent : '#C9CED6' })
    this.text(label, x + w / 2, y + h / 2 + size * 0.36, { size, weight: on ? 600 : 400, fill: on ? C.accent : C.ink, anchor: 'middle' })
    return x + w
  }

  /** The "Mine / All" toggle; returns its right edge. */
  toggle(x: number, y: number, on: 'Mine' | 'All', h = 28): number {
    const w = 56
    this.rect(x, y, 2 * w, h, { r: 8, fill: C.greySoft })
    ;(['Mine', 'All'] as const).forEach((l, i) => {
      if (l === on) this.rect(x + 2 + i * w, y + 2, w - 4, h - 4, { r: 6, fill: C.surface, stroke: C.line })
      this.text(l, x + i * w + w / 2, y + h / 2 + 4.5, { size: 13, weight: l === on ? 600 : 400, fill: l === on ? C.ink : C.muted, anchor: 'middle' })
    })
    return x + 2 * w
  }

  bar(x: number, y: number, w: number, frac: number, color = C.accent, h = 6): void {
    this.rect(x, y, w, h, { r: h / 2, fill: C.greySoft })
    if (frac > 0) this.rect(x, y, Math.max(h, w * frac), h, { r: h / 2, fill: color })
  }

  /** A live dot for one agent, shaped and coloured by phase group; `grey` when the data is not live. */
  dot(cx: number, cy: number, phase: Phase, grey = false, r = 5): void {
    const col = grey ? '#B8BEC7' : PHASE_COLOUR[phase]
    if (phase === 'writing') this.add(round(cx, cy, r, `fill="${col}"`))
    else if (phase === 'testing') this.rect(cx - r + 0.5, cy - r + 0.5, 2 * r - 1, 2 * r - 1, { r: 1.5, fill: col })
    else if (phase === 'fixing') this.add(`<path d="M${cx} ${cy - r - 0.5} L${cx + r + 0.5} ${cy + r - 0.5} L${cx - r - 0.5} ${cy + r - 0.5} Z" fill="${col}"/>`)
    else if (phase === 'waiting') this.add(round(cx, cy, r - 1, `fill="none" stroke="${col}" stroke-width="2.2"`))
    else this.add(round(cx, cy, r - 0.75, `fill="none" stroke="${col}" stroke-width="1.5"`), `<path d="M${cx - 1.6} ${cy - 2.2} v4.4 M${cx + 1.6} ${cy - 2.2} v4.4" stroke="${col}" stroke-width="1.3"/>`)
  }

  checkbox(x: number, y: number, on: boolean, s = 16): void {
    this.rect(x, y, s, s, { r: 4, fill: on ? C.accent : C.surface, stroke: on ? C.accent : '#B8BEC7', sw: 1.5 })
    if (on) this.add(`<path d="M${x + s * 0.25} ${y + s * 0.53} l${s * 0.19} ${s * 0.19} l${s * 0.34} ${-s * 0.4}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`)
  }

  radio(cx: number, cy: number, on: boolean, disabled = false): void {
    this.add(round(cx, cy, 9, `fill="${C.surface}" stroke="${on ? C.accent : disabled ? C.line : '#B8BEC7'}" stroke-width="1.6"`))
    if (on) this.add(round(cx, cy, 5, `fill="${C.accent}"`))
  }

  /** A switch, on or off. */
  switch(x: number, y: number, on: boolean, locked = false): void {
    this.rect(x, y, 36, 20, { r: 10, fill: on ? (locked ? '#9DB0EE' : C.accent) : '#C9CED6' })
    this.add(round(on ? x + 26 : x + 10, y + 10, 7, `fill="#FFFFFF"`))
  }

  tick(cx: number, cy: number, on: boolean): void {
    if (on) {
      this.add(round(cx, cy, 10, `fill="${C.green}"`), `<path d="M${cx - 4.5} ${cy} l3 3 l6 -6.5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`)
    } else this.add(round(cx, cy, 9, `fill="none" stroke="#B8BEC7" stroke-width="1.6" stroke-dasharray="3 2.5"`))
  }

  chevron(x: number, cy: number, dir: 'right' | 'down' = 'right', col = C.muted): void {
    this.add(dir === 'right'
      ? `<path d="M${x} ${cy - 5} l5 5 l-5 5" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`
      : `<path d="M${x - 5} ${cy - 2.5} l5 5 l5 -5" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`)
  }

  close(x: number, y: number): void {
    this.add(`<path d="M${x - 6} ${y - 6} l12 12 M${x + 6} ${y - 6} l-12 12" stroke="${C.muted}" stroke-width="2" stroke-linecap="round"/>`)
  }

  /** A text field: a box with its value (or a grey hint). */
  field(x: number, y: number, w: number, value: string, o: { hint?: boolean; focus?: boolean; h?: number; size?: number; mono?: boolean } = {}): void {
    const h = o.h ?? 36
    const size = o.size ?? 14
    this.rect(x, y, w, h, { r: 8, fill: C.surface, stroke: o.focus ? C.accent : '#C9CED6', sw: o.focus ? 1.5 : 1 })
    this.fit(value, x + 12, y + h / 2 + size * 0.36, w - 24, { size, fill: o.hint ? C.faint : C.ink, family: o.mono ? MONO : undefined })
  }

  /** A command in a code box, with a copy mark; returns its right edge. */
  code(s: string, x: number, y: number, size = 13): number {
    const w = Math.ceil(s.length * size * 0.62 + 52)
    this.rect(x, y, w, 30, { r: 6, fill: C.code, stroke: C.line })
    this.text(s, x + 12, y + 20, { size, family: MONO })
    this.rect(x + w - 26, y + 8, 10, 12, { r: 2, stroke: C.muted, sw: 1.3 })
    this.rect(x + w - 22, y + 11, 10, 12, { r: 2, fill: C.code, stroke: C.muted, sw: 1.3 })
    return x + w
  }

  /** A person's avatar (round, initial) or the service's (square, accent mark) or an agent's (square, violet). */
  avatar(cx: number, cy: number, who: string, kind: 'person' | 'agent' | 'service', r = 16): void {
    if (kind === 'person') {
      this.add(round(cx, cy, r, `fill="${C.greySoft}"`))
      this.text(who.slice(0, 1), cx, cy + 5, { size: 13, weight: 650, fill: C.muted, anchor: 'middle' })
    } else if (kind === 'agent') {
      this.rect(cx - r, cy - r, 2 * r, 2 * r, { r: 7, fill: C.agentSoft, stroke: C.agent, sw: 1.2 })
      this.add(`<path d="M${cx - 6} ${cy - 3} h12 v9 h-12 z M${cx} ${cy - 3} v-4" fill="none" stroke="${C.agent}" stroke-width="1.5"/>`, round(cx - 2.5, cy + 1.5, 1.3, `fill="${C.agent}"`), round(cx + 2.5, cy + 1.5, 1.3, `fill="${C.agent}"`))
    } else {
      this.rect(cx - r, cy - r, 2 * r, 2 * r, { r: 7, fill: C.accent })
      this.add(`<path d="M${cx - 5} ${cy} h10 M${cx} ${cy - 5} v10" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>`)
    }
  }

  scrim(w: number, h: number, opacity = 0.42): void { this.rect(0, 0, w, h, { fill: C.scrim, opacity }) }

  svg(w: number, h: number, title: string, desc: string): string {
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${FONT}">`,
      `  <title>${esc(title)}</title>`,
      `  <desc>${esc(desc)}</desc>`,
      `  <!-- generated by web-mockups.ts; edit the generator, not this file -->`,
      `  <rect width="${w}" height="${h}" fill="${C.page}"/>`,
      ...this.parts.map((p) => `  ${p}`),
      `</svg>`,
      '',
    ].join('\n')
  }
}

// ---- desktop chrome ----
export const DW = 1440
export const DH = 900
export const RAIL = 224
export const TOP = 56
export const PX = RAIL + 32 // page content x
export const PW = DW - PX - 32
export const RIGHT = DW - 32

export const RAIL_ITEMS = ['Now', 'Plans', 'Review queue', 'Agents', 'Runners', 'People room', 'Notifications']

/** The board's name, "Control room" (§6.2 "Name"), as a text wordmark: the only logo. `x`, `y` are the text's start and baseline. */
export const wordmark = (c: Canvas, x: number, y: number, size = 17, anchor: 'start' | 'middle' = 'start'): void => {
  c.text('Control room', x, y, { size, weight: 700, fill: C.accent, anchor })
}

export const desktopChrome = (c: Canvas, active: string, o: { who?: string; pausing?: string } = {}): void => {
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
  const liveX = DW - 64 - tw(who, 14) - 36 - tw('Live', 13, 600)
  c.add(round(liveX - 10, TOP / 2, 4.5, `fill="${C.green}"`))
  c.text('Live', liveX, TOP / 2 + 5, { size: 13, weight: 600, fill: C.green })
  if (o.pausing) c.chip(o.pausing, liveX - 40 - c.chipW(o.pausing, 13), TOP / 2 - 12.5, 'amber', 13)
}

export const pageTitle = (c: Canvas, s: string, y = TOP + 44): void => { c.text(s, PX, y, { size: 24, weight: 650 }) }

export const tone = (status: string): Tone =>
  status === 'Built' ? 'green' : status === 'Late' ? 'red' : status === 'At risk' ? 'amber' : status === 'On track' ? 'green' : 'grey'

/** A section label: a chip in its tone, and an optional muted count after it. */
export const sectionHead = (c: Canvas, label: string, x: number, y: number, t: Tone, count?: string): void => {
  c.chip(label, x, y - 17, t, 13)
  if (count) c.text(count, x + c.chipW(label, 13) + 10, y, { size: 13, fill: C.muted })
}

export const subHead = (c: Canvas, label: string, x: number, y: number): void => { c.text(label, x, y, { size: 12, weight: 650, fill: C.muted }) }

// ======================================================================================================
// §6.0 data
export interface Agent { name: string; where: string; step: string; phase: string; dot: Phase; detail?: string; extra?: string; push: string; vdc?: string; paused?: boolean; lastSeen: string }
export const A3: Agent = { name: 'agent-3', where: "Ana's machine 1", step: '7.6 Room port', phase: 'Waiting for a person for 25 min', dot: 'waiting', push: 'Last push 25 min ago', lastSeen: 'Last seen 09:31: waiting for a person' }
export const A5: Agent = { name: 'agent-5', where: "Ana's machine 1", step: '7.8 Dispatcher', phase: 'Applying fixes for 6 min', dot: 'fixing', detail: 'yarn jest packages/core/src/dispatch/claims.test.ts', extra: 'Checks red (round 1 of 2)', push: 'Last push 12 min ago', lastSeen: 'Last seen 09:31: applying fixes' }
export const A9: Agent = { name: 'agent-9', where: "Ana's machine 2", step: '7.18 People room', phase: 'Paused by Ben 09:12', dot: 'paused', push: 'Last push 40 min ago', vdc: 'May: steps 7.18–7.20 · No merging · Until 2 Apr 2030', paused: true, lastSeen: 'Last seen 09:31: paused' }
export const A7: Agent = { name: 'agent-7', where: "Ben's machine 1", step: '7.3 Sign-in', phase: 'Writing code for 9 min', dot: 'writing', push: 'Last push 12 min ago', lastSeen: 'Last seen 09:31: writing code' }

export const Q76 = {
  subject: 'Step 7.6 of Example plan needs your decision before it can go on: keep the old endpoint?',
  why: "On P1's critical path.",
  rec: 'Recommendation: keep it for now and remove it in P2',
  owner: 'Ana has it · 20 min',
  meta: '25 min · Example plan · P1',
}
export const FENCE = { subject: 'agent-7 tried to push to main and was stopped.', owner: 'Ben has it · 8 min' }
export const RISK = {
  subject: 'P0 of Another example plan is at risk: forecast 3 Apr, deadline 5 Apr, likely by 10 Apr.',
  why: 'Slack 2 working days.',
  meta: '1 h 40 min · Another example plan · P0',
}
export const PR57 = 'PR #57 crosses a security boundary and needs your read.'
export const PACKET = 'Review packet for board is ready.'
export const DECISIONS = '4 decisions to accept or reject.'
export const SINCE_TITLE = 'Since you last looked (14 h)'
export const SINCE = '6 steps merged · 3 PRs opened · 1 stop (fence) · 1 handoff · P1 of Example plan forecast 2 days earlier'
export const OVERNIGHT = "Resolved overnight: Example plan's feature branch red 02:10–02:40, fixed by agent-5"
export const BECOMES = 'Becomes urgent tomorrow 10:00'

/** A monospace string broken after a "/" where it would overrun `max` (about 0.62 em a character), never cut. */
export const monoLines = (str: string, max: number, size: number): string[] => {
  const per = Math.floor(max / (size * 0.62))
  const out: string[] = []
  let rest = str
  while (rest.length > per) {
    const cut = rest.lastIndexOf('/', per - 1)
    const at = cut > 0 ? cut + 1 : per
    out.push(rest.slice(0, at))
    rest = rest.slice(at)
  }
  return [...out, rest]
}

/** An agent card (§6.2): returns its bottom. */
export const agentCard = (c: Canvas, a0: Agent, x: number, y: number, w: number, o: { buttons?: boolean; grey?: boolean; brief?: boolean } = {}): number => {
  // brief: the short card on Now, without the last detail, check state and invitation line
  const a: Agent = o.brief ? { ...a0, detail: undefined, extra: undefined, vdc: undefined } : a0
  const buttons = o.buttons ?? true
  const vdcLines = a.vdc ? wrap(a.vdc, w - 32, 12, 600) : []
  const detailLines = a.detail ? monoLines(a.detail, w - 32, 11) : []
  const h = 26 + 22 + 24 + (detailLines.length ? 20 + (detailLines.length - 1) * 15 : 0) + (a.extra ? 20 : 0) + 20 + vdcLines.length * 17 + (buttons ? 48 : 0) + 14
  c.card(x, y, w, h)
  c.fit(`${a.name} · ${a.where}`, x + 16, y + 26, w - 32, { size: 14, weight: 650 })
  c.fit(a.step, x + 16, y + 48, w - 32, { size: 13 })
  c.dot(x + 21, y + 67, a.dot, o.grey)
  c.fit(o.grey ? a.lastSeen : a.phase, x + 34, y + 72, w - 50, { size: 13, weight: 600, fill: o.grey ? C.muted : C.ink })
  let yy = y + 72
  for (const l of detailLines) {
    yy += l === detailLines[0] ? 20 : 15
    c.text(l, x + 16, yy, { size: 11, fill: C.muted, family: MONO })
  }
  if (a.extra) { yy += 20; c.fit(a.extra, x + 16, yy, w - 32, { size: 12, weight: 600, fill: C.red }) }
  yy += 20
  c.text(a.push, x + 16, yy, { size: 12, fill: C.muted })
  if (a.vdc) { yy += 17; yy = c.text(a.vdc, x + 16, yy, { size: 12, fill: C.agent, weight: 600, max: w - 32, lh: 17 }) }
  if (buttons) {
    let bx = x + 16
    bx = c.button(a.paused ? 'Resume' : 'Pause', bx, yy + 14, { disabled: o.grey, kind: a.paused ? 'primary' : 'secondary' }) + 8
    bx = c.button('Stop', bx, yy + 14, { disabled: o.grey }) + 8
    c.button('Reassign', bx, yy + 14, { disabled: o.grey })
  }
  return y + h
}

export interface AlertCard { subject: string; why?: string; rec?: string; buttons: [string, Kind][]; owner?: string; ownerTake?: boolean; meta: string; tone: 'red' | 'amber'; becomes?: string }

/**
 * An alert card in the §6.2 template: the subject; why it matters now; for an ask, the recommendation; the buttons,
 * the recommended one first and primary, then "Open"; the owner line; its age, plan and tier. Returns its bottom.
 * `stack` puts the primary on its own full-width row (phone).
 */
export const alertCard = (c: Canvas, a: AlertCard, x: number, y: number, w: number, o: { size?: number; btnH?: number; disabled?: boolean; stack?: boolean } = {}): number => {
  const size = o.size ?? 14
  const lh = Math.round(size * 1.4)
  const btnH = o.btnH ?? 32
  const inner = w - 40
  const sub = wrap(a.subject, inner, size, 600).length
  const why = a.why ? wrap(a.why, inner, size - 1).length : 0
  const rec = a.rec ? wrap(a.rec, inner, size - 1).length : 0
  const btnRows = o.stack ? 2 : 1
  const h = 30 + sub * lh + (why ? why * lh : 0) + (rec ? rec * lh : 0) + 12 + btnRows * (btnH + 8) + 6 + (a.becomes ? lh : 0) + lh + 14 + (o.stack ? lh : 0)
  c.card(x, y, w, h, { left: a.tone === 'red' ? C.red : C.amber })
  let yy = c.text(a.subject, x + 20, y + 28, { size, weight: 600, max: inner, lh })
  if (a.why) yy = c.text(a.why, x + 20, yy + lh, { size: size - 1, fill: C.ink, max: inner, lh })
  if (a.rec) yy = c.text(a.rec, x + 20, yy + lh, { size: size - 1, fill: C.muted, max: inner, lh })
  yy += 16
  const sz = size - 1
  let bx = x + 20
  const all: [string, Kind][] = [...a.buttons, ['Open', 'quiet']]
  all.forEach(([label, kind], i) => {
    const dis = o.disabled && label !== 'Open'
    if (o.stack && i === 0) {
      c.button(label, x + 20, yy, { kind, h: btnH, size: sz, w: inner, disabled: dis })
      yy += btnH + 8
      return
    }
    bx = c.button(label, bx, yy, { kind, h: btnH, size: sz, disabled: dis }) + 8
  })
  yy += btnH + 8 + lh - 4
  if (a.becomes) { c.text(a.becomes, x + 20, yy, { size: sz, weight: 600, fill: C.amber }); yy += lh }
  c.text(a.meta, x + 20, yy, { size: sz, fill: C.muted })
  // the owner line: beside the facts on a desktop, under them on a phone
  const [ox, oy, anchor] = o.stack ? [x + 20, yy + lh, 'start' as const] : [x + w - 20, yy, 'end' as const]
  if (a.owner) c.text(a.owner, ox, oy, { size: sz, weight: 600, fill: C.green, anchor })
  if (a.ownerTake) c.text("I'll take it", ox, oy, { size: sz, weight: 600, fill: C.accent, anchor })
  return y + h
}

export const Q76_CARD = (): AlertCard => ({ subject: Q76.subject, why: Q76.why, rec: Q76.rec, buttons: [['Accept assumption', 'primary'], ['Hold step', 'secondary']], owner: Q76.owner, meta: Q76.meta, tone: 'red' })
export const RISK_CARD: AlertCard = { subject: RISK.subject, why: RISK.why, buttons: [['Why at risk', 'primary']], ownerTake: true, meta: RISK.meta, tone: 'amber' }

/** A one-line row (Team, Waiting for you): subject, then its line of facts. Returns its bottom. */
export const listRow = (c: Canvas, x: number, y: number, w: number, subject: string, facts: string, right?: [string, string]): number => {
  c.fit(subject, x + 16, y + 24, w - 32, { size: 14, weight: 600 })
  c.fit(facts, x + 16, y + 44, w - 32 - (right ? tw(right[0], 13, 600) + 16 : 0), { size: 12, fill: C.muted })
  if (right) c.text(right[0], x + w - 16, y + 44, { size: 13, weight: 600, fill: right[1], anchor: 'end' })
  return y + 58
}

// ======================================================================================================
// 01 Plans
export interface PlanCard { name: string; headline: string; headTone: Tone; tiers: { t: string; m: number; n: number; deadline: string; status: string; note?: string }[]; trend?: string; need: string; working: string; dots: Phase[] }
export const desktopPlans = (): string => {
  const c = new Canvas('01-desktop-plans.svg')
  desktopChrome(c, 'Plans')
  pageTitle(c, 'Plans')
  const plans: PlanCard[] = [
    {
      name: 'Another example plan', headline: 'P0 at risk: forecast 3 Apr vs deadline 5 Apr (likely by 10 Apr)', headTone: 'amber',
      tiers: [{ t: 'P0', m: 4, n: 6, deadline: 'Deadline 5 Apr 2030', status: 'At risk' }, { t: 'P1', m: 0, n: 8, deadline: 'No deadline', status: 'No deadline' }],
      trend: 'Forecast moved 1 day later this week', need: '2 need a person', working: '1 agent working', dots: ['writing'],
    },
    {
      name: 'Example plan', headline: 'P1 on track: forecast 8 Apr, likely by 15 Apr, deadline 15 Apr', headTone: 'green',
      tiers: [
        { t: 'P0', m: 5, n: 5, deadline: 'Deadline 20 Mar 2030', status: 'Built', note: 'P0 built: demo due' },
        { t: 'P1', m: 5, n: 9, deadline: 'Deadline 15 Apr 2030', status: 'On track' },
        { t: 'P2', m: 0, n: 7, deadline: 'No deadline', status: 'No deadline' },
      ],
      need: '3 need a person', working: '2 agents working', dots: ['waiting', 'fixing', 'paused'],
    },
    {
      name: 'Third example plan', headline: 'Planning gate pending · Investigator pass queued', headTone: 'grey',
      tiers: [{ t: 'P0', m: 0, n: 5, deadline: 'No deadline', status: 'No deadline' }],
      need: '1 needs a person', working: 'No agents working', dots: [],
    },
  ]
  const cw = (PW - 2 * 24) / 3
  const ch = 470
  plans.forEach((p, i) => {
    const x = PX + i * (cw + 24)
    const y = TOP + 76
    c.card(x, y, cw, ch)
    c.fit(p.name, x + 24, y + 38, cw - 48, { size: 18, weight: 650 })
    const hy = c.text(p.headline, x + 24, y + 66, { size: 14, weight: 600, fill: { amber: C.amber, green: C.green, grey: C.muted, red: C.red, accent: C.accent }[p.headTone], max: cw - 48, lh: 20 })
    let ty = hy + 40
    for (const t of p.tiers) {
      c.text(t.t, x + 24, ty, { size: 13, weight: 700 })
      c.text(`${t.m} of ${t.n} steps`, x + 52, ty, { size: 13, fill: C.muted })
      if (t.status) c.chip(t.status, x + cw - 24 - c.chipW(t.status), ty - 15, tone(t.status))
      c.bar(x + 24, ty + 10, cw - 48, t.m / t.n, t.m === t.n ? C.green : C.accent)
      c.text(t.deadline, x + 24, ty + 36, { size: 12, fill: C.ink })
      if (t.note) c.text(t.note, x + cw - 24, ty + 36, { size: 12, weight: 600, fill: C.green, anchor: 'end' })
      ty += 70
    }
    const by = y + ch - 104
    c.line(x + 24, by, x + cw - 24, by)
    if (p.trend) {
      c.add(`<path d="M${x + 26} ${by + 30} l8 -8 M${x + 28} ${by + 22} h6 v6" fill="none" stroke="${C.amber}" stroke-width="1.8" stroke-linecap="round"/>`)
      c.fit(p.trend, x + 44, by + 30, cw - 68, { size: 13, fill: C.amber, weight: 600 })
    }
    const ly = by + 66
    c.text(p.need, x + 24, ly, { size: 13, weight: 600, fill: C.accent })
    c.line(x + 24, ly + 3, x + 24 + tw(p.need, 13, 600), ly + 3, C.accent)
    let wx = x + 24 + tw(p.need, 13, 600) + 24
    p.dots.forEach((d) => { c.dot(wx + 4, ly - 5, d, false, 4.5); wx += 13 })
    c.text(p.working, wx + 6, ly, { size: 13, fill: C.muted })
  })
  return c.svg(DW, DH, 'Board, desktop: Plans (agent-control-room-plan §6.2, Flow A1)', 'The Plans page: three plan cards sorted by urgency, each with the headline for its worst unfinished tier, per-tier progress, deadline and status chip, the forecast trend, a link to the items that need a person and the agents working with their phase dots. Invented example data (§6.0).')
}

// ======================================================================================================
// 02 A plan
export const legend = (c: Canvas, x: number, y: number): void => {
  let lx = x
  for (const p of ['writing', 'testing', 'fixing', 'waiting', 'paused'] as Phase[]) {
    c.dot(lx + 4, y - 4, p, false, 4.5)
    c.text(p, lx + 13, y, { size: 11, fill: C.muted })
    lx += 13 + tw(p, 11) + 14
  }
}

export const desktopPlan = (): string => {
  const c = new Canvas('02-desktop-plan.svg')
  desktopChrome(c, 'Plans')
  pageTitle(c, 'Example plan')
  c.chip('Rooms: stand-in', PX + tw('Example plan', 24, 650) + 16, TOP + 26, 'grey')
  let bx = RIGHT - c.btnW('Set deadlines')
  c.button('Set deadlines', bx, TOP + 20)
  bx -= c.btnW('Pause plan') + 10
  c.button('Pause plan', bx, TOP + 20)

  // tiers strip
  const sy = TOP + 70
  const tW = (PW - 2 * 16) / 3
  const tiers = [
    { t: 'P0', m: 5, n: 5, fc: '', dl: 'Deadline 20 Mar 2030', st: 'Built', note: 'P0 built: demo due' },
    { t: 'P1', m: 5, n: 9, fc: 'Forecast 8 Apr, likely by 15 Apr', dl: 'Deadline 15 Apr 2030', st: 'On track', note: 'Moved 1 time · First set 1 Apr 2030 · +10 working days' },
    { t: 'P2', m: 0, n: 7, fc: 'Forecast 20 May, likely by 3 Jun', dl: 'No deadline', st: 'No deadline' },
  ]
  tiers.forEach((t, i) => {
    const x = PX + i * (tW + 16)
    c.card(x, sy, tW, 132)
    c.text(t.t, x + 16, sy + 26, { size: 15, weight: 700 })
    c.text(`${t.m} of ${t.n} steps`, x + 46, sy + 26, { size: 13, fill: C.muted })
    if (t.st) c.chip(t.st, x + tW - 16 - c.chipW(t.st), sy + 10, tone(t.st))
    c.bar(x + 16, sy + 38, tW - 32, t.m / t.n, t.m === t.n ? C.green : C.accent)
    if (t.fc) c.fit(t.fc, x + 16, sy + 66, tW - 32, { size: 12, fill: C.muted })
    c.text(t.dl, x + 16, sy + 86, { size: 12, weight: 600 })
    if (t.note) c.text(t.note, x + 16, sy + 106, { size: 12, weight: 600, fill: t.t === 'P0' ? C.green : C.amber, max: tW - 32, lh: 16 })
  })

  // graph, P1 open to its areas
  const gx = PX
  const gy = sy + 148
  const gw = 640
  const ROW = 34
  const rows: { indent: number; label: string; count: string; frac: number; open?: boolean; dots: Phase[] }[] = [
    { indent: 0, label: 'P0', count: '5 of 5', frac: 1, dots: [] },
    { indent: 0, label: 'P1', count: '5 of 9', frac: 5 / 9, open: true, dots: ['waiting', 'fixing'] },
    { indent: 1, label: 'rooms', count: '1 of 3', frac: 1 / 3, dots: ['waiting'] },
    { indent: 1, label: 'controls', count: '1 of 3', frac: 1 / 3, dots: ['fixing'] },
    { indent: 1, label: 'board', count: '3 of 3', frac: 1, dots: [] },
    { indent: 0, label: 'P2', count: '0 of 7', frac: 0, dots: ['paused'] },
  ]
  const gh = 58 + rows.length * ROW + 40
  c.card(gx, gy, gw, gh)
  let x = gx + 16
  x = c.button('Fold all', x, gy + 14, { h: 28, size: 12 }) + 8
  x = c.button('Open all', x, gy + 14, { h: 28, size: 12 }) + 8
  c.button('Critical path only', x, gy + 14, { h: 28, size: 12 })
  let ry = gy + 58
  for (const r of rows) {
    const ix = gx + 18 + r.indent * 22
    c.line(gx + 1, ry, gx + gw - 1, ry)
    const mid = ry + ROW / 2
    c.chevron(ix + 4, mid, r.open ? 'down' : 'right')
    c.text(r.label, ix + 18, mid + 5, { size: 13, weight: r.indent === 0 ? 700 : 600 })
    c.text(r.count, gx + 300, mid + 5, { size: 12, fill: C.muted })
    c.bar(gx + 370, mid - 3, 140, r.frac, r.frac === 1 ? C.green : C.accent)
    r.dots.forEach((d, i) => c.dot(gx + gw - 26 - i * 16, mid, d, false, 5))
    ry += ROW
  }
  c.line(gx + 1, ry, gx + gw - 1, ry)
  legend(c, gx + 18, ry + 26)

  // velocity, under the graph
  const vy0 = gy + gh + 16
  const vh0 = DH - 24 - vy0
  c.card(gx, vy0, gw, vh0)
  c.text('Velocity', gx + 16, vy0 + 26, { size: 14, weight: 650 })
  const vx = gx + 16
  const vy = vy0 + 44
  const vw = 280
  const vh = vh0 - 60
  c.line(vx, vy + vh, vx + vw, vy + vh)
  c.add(`<polyline points="${[0, 1, 1, 2, 3, 3, 4, 5, 5].map((v, i) => `${vx + i * (vw * 0.6 / 8)},${vy + vh - (v / 9) * vh}`).join(' ')}" fill="none" stroke="${C.accent}" stroke-width="2"/>`)
  c.add(`<polyline points="${vx + vw * 0.6},${vy + vh - (5 / 9) * vh} ${vx + vw * 0.9},${vy}" fill="none" stroke="${C.accent}" stroke-width="1.5" stroke-dasharray="4 4"/>`)
  c.line(vx + vw * 0.9, vy - 4, vx + vw * 0.9, vy + vh, C.amber, 'stroke-width="1.5"')
  c.text('Deadline 15 Apr 2030', vx + vw * 0.9 - 6, vy + 8, { size: 10, fill: C.amber, anchor: 'end' })
  c.text('P1 burn-up · 5 of 9 steps merged', gx + 28 + tw('Velocity', 14, 650), vy0 + 26, { size: 12, weight: 600, fill: C.muted })
  c.text('0.8 steps merged per working day over the last 10 working days', vx + vw + 28, vy + 16, { size: 13, max: gw - vw - 76, fill: C.muted, lh: 19 })

  // agents panel
  const ax = gx + gw + 24
  const aw = RIGHT - ax
  c.text('Agents on this plan', ax, gy + 18, { size: 15, weight: 650 })
  let ay = gy + 32
  for (const a of [A3, A5, A9]) ay = agentCard(c, a, ax, ay, aw) + 12
  return c.svg(DW, DH, 'Board, desktop: a plan (agent-control-room-plan §6.2, Flows A2 to A4, D3, E3)', 'Example plan: header with Rooms: stand-in, Pause plan and Set deadlines; the tiers strip with progress, forecast, deadline, status chip and the revision line; the graph folded to tiers with P1 open to its review areas, live phase dots shaped and coloured by phase with a legend; velocity with the burn-up and deadline line; and the agents agent-3, agent-5 and agent-9 with their last push and controls. Invented example data (§6.0).')
}

// ======================================================================================================
// 03 Now, desktop
export const sinceStrip = (c: Canvas, x: number, y: number, w: number): number => {
  const h = 84
  c.card(x, y, w, h, { fill: C.accentSoft, stroke: '#D5DDF8' })
  c.chevron(x + 22, y + 22, 'down', C.accent)
  c.text(SINCE_TITLE, x + 36, y + 27, { size: 14, weight: 650, fill: C.accent })
  c.fit(SINCE, x + 20, y + 52, w - 40, { size: 13 })
  c.fit(OVERNIGHT, x + 20, y + 72, w - 40, { size: 13, fill: C.muted })
  return y + h
}

export const planFilters = (c: Canvas, x: number, y: number): void => {
  let fx = x
  for (const p of ['Example plan', 'Another example plan', 'Third example plan']) fx = c.pill(p, fx, y, false) + 8
}

export const desktopNow = (): string => {
  const c = new Canvas('03-desktop-now.svg')
  desktopChrome(c, 'Now')
  pageTitle(c, 'Now')
  let y = sinceStrip(c, PX, TOP + 64, PW) + 14
  planFilters(c, PX, y)
  y += 48
  const lw = 640
  const top = y
  sectionHead(c, 'Urgent', PX, y + 4, 'red')
  y += 26
  subHead(c, 'Yours', PX, y)
  y = alertCard(c, Q76_CARD(), PX, y + 8, lw) + 18
  subHead(c, 'Team (owned by others)', PX, y)
  c.card(PX, y + 8, lw, 58, { left: C.red })
  listRow(c, PX + 4, y + 8, lw - 4, FENCE.subject, 'Another example plan · P0', [FENCE.owner, C.green])
  y += 8 + 58 + 36
  sectionHead(c, 'At risk', PX, y, 'amber')
  alertCard(c, RISK_CARD, PX, y + 14, lw)

  const rx = PX + lw + 32
  const rw = RIGHT - rx
  let r = top
  sectionHead(c, 'Waiting for you', rx, r + 4, 'accent', '3 · oldest 3 h')
  r += 20
  c.card(rx, r, rw, 208)
  listRow(c, rx, r + 2, rw, PR57, 'Another example plan · P0 · 50 min')
  c.text(BECOMES, rx + 16, r + 66, { size: 12, weight: 600, fill: C.amber })
  c.line(rx + 16, r + 82, rx + rw - 16, r + 82)
  listRow(c, rx, r + 84, rw, DECISIONS, 'Example plan · P1 · 3 h')
  c.line(rx + 16, r + 144, rx + rw - 16, r + 144)
  listRow(c, rx, r + 146, rw, PACKET, 'Example plan · P1 · 20 min')
  r += 208 + 36
  sectionHead(c, 'Agents', rx, r, 'grey')
  c.toggle(rx + rw - 112, r - 19, 'Mine')
  r += 14
  for (const a of [A3, A5, A9]) r = agentCard(c, a, rx, r, rw, { buttons: false, brief: true }) + 10
  return c.svg(DW, DH, 'Board, desktop: Now (agent-control-room-plan §6.2, Flows A5, C0 to C3)', 'The Now page: the Since you last looked strip; plan filter chips; Urgent split into Yours (the step 7.6 decision card with why, recommendation, Accept assumption as primary, Hold step, Open and the owner line) and Team (agent-7 stopped at the fence, Ben has it); At risk (P0 of Another example plan, Why at risk and I\'ll take it); Waiting for you, 3, oldest 3 h, with PR #57 becoming urgent tomorrow 10:00, the decision batch and the packet; and Agents with Mine selected (agent-3, agent-5, agent-9). Invented example data (§6.0).')
}

// ======================================================================================================
// 04 Deadlines
export const dimmedPlan = (c: Canvas): void => {
  pageTitle(c, 'Example plan')
  ;[0, 1, 2].forEach((i) => c.card(PX + i * ((PW - 32) / 3 + 16), TOP + 70, (PW - 32) / 3, 118))
  c.card(PX, TOP + 204, 640, DH - TOP - 228)
  c.card(PX + 664, TOP + 204, PW - 664, DH - TOP - 228)
  c.scrim(DW, DH)
}

export const sheet = (c: Canvas, title: string, w = 560): number => {
  const sx = DW - w
  c.rect(sx, 0, w, DH, { fill: C.surface })
  c.text(title, sx + 32, 52, { size: 20, weight: 650 })
  c.close(DW - 38, 42)
  return sx
}

export const desktopDeadlines = (): string => {
  const c = new Canvas('04-desktop-deadlines.svg')
  desktopChrome(c, 'Plans')
  dimmedPlan(c)
  const sx = sheet(c, 'Deadlines for Example plan')
  const fx = sx + 72
  const ix = sx + 240
  const iw = DW - 32 - ix
  let y = 96
  // P0
  c.text('P0', sx + 32, y + 24, { size: 15, weight: 700 })
  c.field(fx, y, 150, '20 Mar 2030')
  c.fit('P0 built: demo due', ix, y + 23, iw, { size: 13, weight: 600, fill: C.green })
  y += 70
  // P1
  c.text('P1', sx + 32, y + 24, { size: 15, weight: 700 })
  c.field(fx, y, 150, '15 Apr 2030')
  c.fit('Forecast 8 Apr, likely by 15 Apr', ix, y + 16, iw, { size: 13, fill: C.muted })
  c.text('Moved 1 time · First set 1 Apr 2030 · +10 working days', ix, y + 36, { size: 12, weight: 600, fill: C.amber, max: iw, lh: 17 })
  y += 86
  // P2, being edited
  c.text('P2', sx + 32, y + 24, { size: 15, weight: 700 })
  c.field(fx, y, 150, '31 May 2030', { focus: true })
  c.fit('Forecast 20 May, likely by 3 Jun', ix, y + 23, iw, { size: 13, fill: C.muted })
  c.rect(fx, y + 50, DW - 32 - fx, 76, { r: 8, fill: C.amberSoft })
  c.fit('→ At risk (forecast 20 May, likely by 3 Jun)', fx + 14, y + 74, DW - 60 - fx, { size: 13, weight: 600, fill: C.amber })
  c.button('Use likely date (3 Jun)', fx + 14, y + 84, { h: 30, size: 12 })
  y += 156
  c.button('Save deadlines', sx + 32, y, { kind: 'primary', h: 38, size: 14 })
  c.button('Cancel', sx + 32 + c.btnW('Save deadlines', 14) + 10, y, { h: 38, size: 14 })
  y += 76
  c.line(sx + 32, y - 20, DW - 32, y - 20)
  c.text('Deadlines history', sx + 32, y + 6, { size: 14, weight: 650 })
  c.text('P1', sx + 32, y + 36, { size: 13, weight: 700 })
  c.text('1 Apr 2030 → 15 Apr 2030, Ana, 25 Mar 2030: waiting on the room host', sx + 60, y + 36, { size: 13, fill: C.muted, max: DW - 92 - sx, lh: 19 })
  return c.svg(DW, DH, 'Board, desktop: Deadlines for a plan (agent-control-room-plan §6.2, Flows D1, D4)', 'The Deadlines sheet over a dimmed plan page: P0 20 Mar 2030, built; P1 15 Apr 2030 with its forecast and Moved 1 time, First set 1 Apr 2030, +10 working days; P2 being set to 31 May 2030 with the preview At risk and Use likely date (3 Jun); no reason field, because no existing date moves; Save deadlines and Cancel; and the deadlines history. Invented example data (§6.0).')
}

// ======================================================================================================
// 05 Review queue
export interface QItem { diff?: boolean; group: string; subject: string; facts: string; slack: string; cost?: string; read: string; becomes?: string }
export const QUEUE: QItem[] = [
  { group: 'Security reads', subject: PR57, facts: 'Another example plan · controls · P0 · 50 min · +212 −40 in 6 files', diff: true, slack: 'Slack 2 working days', cost: 'Costs P0 ~1.5 days per day waiting', read: '~10 min', becomes: BECOMES },
  { group: 'Decision batches', subject: DECISIONS, facts: 'Example plan · P1 · 3 h', slack: 'Slack 5 working days', read: '~10 min' },
  { group: 'Review packets', subject: PACKET, facts: 'Example plan · board · P1 · 20 min', slack: 'Slack 5 working days', read: '~20 min' },
  { group: 'Drafts to approve', subject: 'Upstream check draft ready for Third example plan.', facts: 'Third example plan · 1 day', slack: 'No deadline', read: '~5 min' },
]

export const desktopQueue = (): string => {
  const c = new Canvas('05-desktop-review-queue.svg')
  desktopChrome(c, 'Review queue')
  pageTitle(c, 'Review queue')
  const bx = c.button('Start reviewing (4, ~45 min)', PX, TOP + 70, { kind: 'primary', h: 36, size: 14 }) + 10
  c.button('Clear what blocks P0', bx, TOP + 70, { h: 36, size: 14 })
  const lw = 720
  let y = TOP + 140
  for (const q of QUEUE) {
    c.text(q.group, PX, y, { size: 14, weight: 650 })
    y += 10
    const h = q.becomes ? 106 : 74
    c.card(PX, y, lw, h)
    c.fit(q.subject, PX + 20, y + 28, lw - 260, { size: 14, weight: 600 })
    c.text(q.facts, PX + 20, y + 50, { size: 12, fill: C.muted })
    c.text(q.slack, PX + lw - 20, y + 28, { size: 12, weight: 600, anchor: 'end' })
    c.text(q.read, PX + lw - 20, y + 50, { size: 12, fill: C.muted, anchor: 'end' })
    if (q.cost) c.text(q.cost, PX + 20, y + 72, { size: 12, fill: C.ink })
    if (q.diff) c.text('View diff', PX + lw - 20, y + 72, { size: 12, weight: 600, fill: C.accent, anchor: 'end' })
    if (q.becomes) c.text(q.becomes, PX + 20, y + 90, { size: 12, weight: 600, fill: C.amber })
    y += h + 26
  }
  // take in
  const tx = PX + lw + 32
  const tW = RIGHT - tx
  c.text('Take in', tx, TOP + 150, { size: 14, weight: 650 })
  let ty = TOP + 160
  const TR = 84
  c.card(tx, ty, tW, 2 * TR + 72)
  ;['7.10 Pause and stop', '7.11 Verifiers'].forEach((node, i) => {
    const ry = ty + 8 + i * TR
    if (i) c.line(tx + 16, ry, tx + tW - 16, ry)
    c.checkbox(tx + 18, ry + 16, true)
    c.fit(`Example plan · ${node}`, tx + 48, ry + 29, tW - 140, { size: 14, weight: 650 })
    c.text('View diff', tx + tW - 20, ry + 29, { size: 13, weight: 600, fill: C.accent, anchor: 'end' })
    c.fit('+120 −8 in 3 files · 2 commits · Checks passed', tx + 48, ry + 50, tW - 68, { size: 12, fill: C.ink })
    c.text('Pushed 2 h ago', tx + 48, ry + 70, { size: 12, fill: C.muted })
  })
  ty += 8 + 2 * TR + 12
  c.button('Take in 2', tx + 16, ty, { kind: 'primary', h: 36, size: 14 })
  c.text('2 cloud branches ready to take in.', tx + 16 + c.btnW('Take in 2', 14) + 16, ty + 23, { size: 13, fill: C.muted })
  return c.svg(DW, DH, 'Board, desktop: Review queue (agent-control-room-plan §6.2, Flows C4, G1)', 'The Review queue sorted by slack, then oldest first: Start reviewing (4, ~45 min) and Clear what blocks P0; PR #57 with its diff stat, View diff, Slack 2 working days, Costs P0 ~1.5 days per day waiting, ~10 min and the amber Becomes urgent tomorrow 10:00; 4 decisions; the review packet for board; the upstream check draft with No deadline; and Take in with two ticked cloud branches, each with its step, +120 −8 in 3 files · 2 commits · Checks passed, Pushed 2 h ago and View diff, and Take in 2. Invented example data (§6.0).')
}

// ======================================================================================================
// 06 People room
export const desktopPeople = (): string => {
  const c = new Canvas('06-desktop-people-room.svg')
  desktopChrome(c, 'People room')
  pageTitle(c, 'People room')
  c.text('Example plan · people', PX + tw('People room', 24, 650) + 16, TOP + 44, { size: 15, fill: C.muted })
  const mw = 860
  let y = TOP + 80
  const msg = (who: string, kind: 'person' | 'agent' | 'service', when: string, text: string, tag?: string): void => {
    c.avatar(PX + 16, y + 16, who, kind)
    c.text(who, PX + 44, y + 12, { size: 13, weight: 650, fill: kind === 'agent' ? C.agent : C.ink })
    let hx = PX + 44 + tw(who, 13, 650) + 10
    if (tag) { hx = c.chip(tag, hx, y - 1, kind === 'agent' ? 'accent' : 'grey', 11) + 8 }
    if (when) c.text(when, hx, y + 12, { size: 12, fill: C.faint })
    const end = text ? c.text(text, PX + 44, y + 36, { size: 14, max: mw - 60 }) : y + 12
    y = end + 30
  }
  msg('Control room', 'service', '', 'P0 built: 12 PRs merged, 9 working days, 2 working days early against its deadline', 'system')
  msg('Control room', 'service', '25 Mar 2030', 'Ana moved P1 of Example plan from 1 Apr 2030 to 15 Apr 2030: waiting on the room host', 'system')
  // the ask
  msg("agent-3 · Ana's machine 1", 'agent', '09:15', '', 'agent')
  y -= 18
  const h = 236
  c.card(PX + 44, y, mw - 44, h, { left: C.agent })
  c.text('agent-3 asks Ana:', PX + 66, y + 30, { size: 14, weight: 650 })
  const wl = 'Waiting for Ana · 25 min'
  c.chip(wl, PX + mw - 20 - c.chipW(wl), y + 13, 'amber')
  c.text('Keep the old endpoint?', PX + 66, y + 56, { size: 14 })
  c.text('Recommendation: keep it for now and remove it in P2', PX + 66, y + 82, { size: 14, fill: C.muted })
  let bx = PX + 66
  bx = c.button('Accept assumption', bx, y + 100, { kind: 'primary' }) + 8
  bx = c.button('Hold step', bx, y + 100) + 8
  c.button('Reassign', bx, y + 100)
  c.line(PX + 66, y + 150, PX + mw - 20, y + 150)
  c.avatar(PX + 80, y + 182, 'Ben', 'person', 13)
  c.text('Ben (not asked)', PX + 102, y + 176, { size: 13, weight: 650 })
  c.text('Use the stand-in for now', PX + 102, y + 200, { size: 14 })
  y += h + 16
  // composer
  const cy = DH - 76
  c.rect(PX, cy, mw, 48, { r: 10, fill: C.surface, stroke: '#C9CED6' })
  c.text('Write a note…', PX + 16, cy + 30, { size: 14, fill: C.faint })
  c.button('Send', PX + mw - 16 - c.btnW('Send'), cy + 8, { kind: 'primary' })
  return c.svg(DW, DH, 'Board, desktop: People room (agent-control-room-plan §3.15, §6.2, Flow I)', 'Example plan · people: a Control room post, with its system badge, that P0 is built; a Control room deadline note; agent-3\'s ask with its agent badge, the question, the recommendation, Accept assumption, Hold step and Reassign, and Waiting for Ana · 25 min; Ben\'s typed reply marked Ben (not asked); the composer; and a key showing that people, agents and the service look different. Invented example data (§6.0).')
}

// ======================================================================================================
// ---- phone ----
export const MW = 390
export const MH = 844
export const M = 16
export const BAR = MH - 84

export const phoneTop = (c: Canvas, title: string, o: { live?: boolean } = {}): void => {
  const live = o.live ?? true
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

export const phoneBottom = (c: Canvas, active: string): void => {
  c.rect(0, BAR, MW, 84, { fill: C.surface })
  c.line(0, BAR, MW, BAR)
  const items = ['Now', 'Plans', 'Queue', 'Agents', 'More']
  const slot = MW / items.length
  items.forEach((it, i) => {
    const cx = slot * i + slot / 2
    const on = it === active
    const col = on ? C.accent : C.muted
    c.rect(cx - 11, BAR + 12, 22, 22, { r: 6, stroke: col, sw: 1.6, fill: on ? C.accentSoft : undefined })
    c.text(it, cx, BAR + 52, { size: 12, weight: on ? 600 : 400, fill: col, anchor: 'middle' })
  })
  c.rect(MW / 2 - 67, MH - 10, 134, 5, { r: 2.5, fill: C.ink, opacity: 0.8 })
}

export const phoneNowBody = (c: Canvas, o: { since?: boolean; disabled?: boolean; y?: number } = {}): number => {
  let y = o.y ?? 112
  const w = MW - 2 * M
  if (o.since ?? true) {
    c.card(M, y, w, 64, { fill: C.accentSoft, stroke: '#D5DDF8' })
    c.chevron(M + 20, y + 20, 'right', C.accent)
    c.text(SINCE_TITLE, M + 34, y + 25, { size: 14, weight: 650, fill: C.accent })
    c.fit('6 steps merged · 3 PRs opened · 1 stop (fence) · …', M + 16, y + 48, w - 32, { size: 12, fill: C.ink })
    y += 64 + 14
  }
  sectionHead(c, 'Urgent', M, y + 18, 'red')
  y += 46
  subHead(c, 'Yours', M, y)
  y = alertCard(c, Q76_CARD(), M, y + 8, w, { size: 15, btnH: 44, stack: true, disabled: o.disabled }) + 16
  subHead(c, 'Team (owned by others)', M, y)
  c.card(M, y + 8, w, 76, { left: C.red })
  const fe = c.text(FENCE.subject, M + 20, y + 32, { size: 13, weight: 600, max: w - 36, lh: 18 })
  c.text(FENCE.owner, M + 20, fe + 22, { size: 12, weight: 600, fill: C.green })
  y += 8 + 76 + 18
  sectionHead(c, 'At risk', M, y + 18, 'amber')
  return alertCard(c, RISK_CARD, M, y + 32, w, { size: 15, btnH: 44, stack: true, disabled: o.disabled })
}

export const phoneNow = (): string => {
  const c = new Canvas('07-phone-now.svg')
  phoneTop(c, 'Now')
  phoneNowBody(c)
  phoneBottom(c, 'Now')
  return c.svg(MW, MH, 'Board, phone: Now (agent-control-room-plan §6.2, Flows A5, C2)', 'The Now page on a phone: Since you last looked, collapsed; Urgent, Yours: the step 7.6 decision with its why line, recommendation, Accept assumption first and full width, Hold step and Open, all 44 px tall, and Ana has it; Team: agent-7 stopped, Ben has it; At risk below; the bottom bar Now, Plans, Queue, Agents, More. Invented example data (§6.0).')
}

/** A bottom sheet on a phone; `draw` lays it out from y and returns its bottom. */
export const phoneSheet = (c: Canvas, height: number, draw: (top: number) => void): number => {
  c.scrim(MW, MH, 0.45)
  const top = MH - height
  c.add(`<path d="M0 ${top + 18} a18 18 0 0 1 18 -18 h${MW - 36} a18 18 0 0 1 18 18 V${MH} H0 Z" fill="${C.surface}"/>`)
  c.rect(MW / 2 - 20, top + 8, 40, 4, { r: 2, fill: C.line })
  draw(top)
  return top
}

export const option = (c: Canvas, label: string, y: number, on: boolean, w = MW - 2 * M): number => {
  c.rect(M, y, w, 52, { r: 10, fill: on ? C.accentSoft : C.surface, stroke: on ? C.accent : C.line, sw: on ? 1.5 : 1 })
  c.radio(M + 24, y + 26, on)
  c.fit(label, M + 44, y + 31, w - 60, { size: 15, weight: on ? 600 : 400 })
  return y + 52
}

export const phonePause = (): string => {
  const c = new Canvas('08-phone-pause-all.svg')
  phoneTop(c, 'Now')
  phoneNowBody(c)
  phoneBottom(c, 'Now')
  const top = phoneSheet(c, 440, (t) => {
    let y = t + 52
    c.text('Pause agents', M, y, { size: 20, weight: 700 })
    y += 20
    y = option(c, 'My agents (2)', y, true) + 10
    y = option(c, 'This plan (2)', y, false) + 10
    y = option(c, "Everyone's (3)", y, false) + 22
    y = c.text('Each finishes its current change, pushes it and waits.', M, y, { size: 14, fill: C.muted, max: MW - 2 * M }) + 20
    c.button('Pause', M, y, { kind: 'primary', h: 44, size: 15, w: MW - 2 * M })
    c.button('Cancel', M, y + 54, { h: 44, size: 15, w: MW - 2 * M })
  })
  // what the top bar shows after "Pause" (an inset: the next state, not this one)
  // a mockup annotation, not part of the screen: the dashed inset shows the next state's top bar chip (§6.0)
  const iy = top - 84
  c.rect(M, iy, MW - 2 * M, 68, { r: 10, fill: C.surface, stroke: C.faint, dash: '5 4' })
  const chipText = 'Pausing: 1 of 2 paused · agent-5 is finishing its current change'
  c.rect(M + 14, iy + 12, MW - 2 * M - 28, 44, { r: 12, fill: C.amberSoft })
  c.add(round(M + 27, iy + 27, 3.5, `fill="${C.amber}"`))
  c.text(chipText, M + 36, iy + 30, { size: 12, weight: 600, fill: C.amber, max: MW - 2 * M - 64, lh: 16 })
  return c.svg(MW, MH, 'Board, phone: Pause (agent-control-room-plan §6.2 Confirmations, Flow B1, B3)', 'The Pause agents sheet over Now: My agents (2) selected, This plan (2), Everyone\'s (3); Each finishes its current change, pushes it and waits; Pause and Cancel as 44 px buttons. A dashed inset, a mockup annotation and not part of the screen, shows the next state\'s top bar chip Pausing: 1 of 2 paused · agent-5 is finishing its current change. Invented example data (§6.0).')
}

export const phoneStop = (): string => {
  const c = new Canvas('09-phone-agent.svg')
  phoneTop(c, 'Now')
  phoneNowBody(c)
  phoneBottom(c, 'Now')
  phoneSheet(c, 520, (t) => {
    let y = t + 52
    c.text('Stop agent-7?', M, y, { size: 20, weight: 700 })
    c.fit(`${A7.step} · ${A7.where}`, M, y + 24, MW - 2 * M, { size: 13, fill: C.muted })
    y += 42
    y = option(c, 'Stop and hold the step', y, true) + 10
    y = option(c, 'Stop and free the step', y, false) + 18
    y = c.text("Unpushed: 3 files changed since its last push 12 min ago, on Ben's machine 1.", M, y, { size: 14, weight: 600, fill: C.amber, max: MW - 2 * M }) + 26
    c.text('Reason (optional)', M, y, { size: 13, weight: 650 })
    c.field(M, y + 10, MW - 2 * M, '', { h: 44 })
    y += 72
    c.button('Stop', M, y, { kind: 'danger', h: 44, size: 15, w: MW - 2 * M })
    c.button('Cancel', M, y + 54, { h: 44, size: 15, w: MW - 2 * M })
  })
  return c.svg(MW, MH, 'Board, phone: Stop an agent (agent-control-room-plan §6.2 Confirmations, Flow B4)', 'The Stop sheet for agent-7, opened from its fence-refused alert: Stop and hold the step selected, Stop and free the step, the stakes line Unpushed: 3 files changed since its last push 12 min ago, on Ben\'s machine 1, Reason (optional), and Stop and Cancel as 44 px buttons. Invented example data (§6.0).')
}

export const phoneNotLive = (): string => {
  const c = new Canvas('10-phone-not-live.svg')
  phoneTop(c, 'Now', { live: false })
  const w = MW - 2 * M
  let y = 112
  c.rect(M, y, w, 96, { r: 10, fill: C.greySoft, stroke: C.line })
  c.add(round(M + 18, y + 22, 4.5, `fill="${C.grey}"`))
  let e = c.text("The control room isn't answering since 09:31. Your runners keep working; nothing new starts.", M + 32, y + 27, { size: 13, weight: 600, max: w - 46, lh: 18 })
  e = c.text('Actions are off until the board is live again.', M + 32, e + 22, { size: 13, fill: C.muted, max: w - 46, lh: 18 })
  y += 96 + 12
  c.text('as of 09:31', MW - M, y + 12, { size: 12, weight: 600, fill: C.muted, anchor: 'end' })
  sectionHead(c, 'Urgent', M, y + 18, 'red')
  y += 34
  y = alertCard(c, Q76_CARD(), M, y, w, { size: 15, btnH: 44, stack: true, disabled: true }) + 20
  sectionHead(c, 'Agents', M, y + 18, 'grey')
  y += 32
  for (const a of [A5, A3]) y = agentCard(c, a, M, y, w, { buttons: false, grey: true }) + 10
  phoneBottom(c, 'Now')
  return c.svg(MW, MH, 'Board, phone: not live (agent-control-room-plan §6.2 Live indicator, Flow A1w)', 'The Now page on a phone without the live feed: a grey dot and the message The control room isn\'t answering since 09:31. Your runners keep working; nothing new starts. Actions are off until the board is live again; data marked as of 09:31; the 7.6 card with its request buttons off and Open enabled; agent cards Last seen 09:31: applying fixes. Invented example data (§6.0).')
}

// ======================================================================================================
// 11 Sign in
export const desktopSignIn = (): string => {
  const c = new Canvas('11-desktop-sign-in.svg')
  const cw = 440
  const ch = 260
  const cy = (DH - ch) / 2
  const xs = [DW / 2 - cw - 40, DW / 2 + 40]
  xs.forEach((x, i) => {
    c.card(x, cy, cw, ch)
    wordmark(c, x + cw / 2, cy + 58, 26, 'middle')
    c.text('Plans built with agents, and the people who steer them.', x + cw / 2, cy + 88, { size: 13, fill: C.muted, anchor: 'middle' })
    c.button('Sign in with GitHub', x + 60, cy + 110, { kind: 'primary', h: 44, size: 15, w: cw - 120 })
    if (i === 1) {
      c.rect(x + 32, cy + 176, cw - 64, 58, { r: 8, fill: C.redSoft })
      c.text("You're not on this control room's roster. Ask a maintainer to add you.", x + 48, cy + 199, { size: 13, weight: 600, fill: C.red, max: cw - 96, lh: 18 })
    }
  })
  c.line(DW / 2, cy - 20, DW / 2, cy + ch + 20, C.faint, 'stroke-dasharray="6 5"')
  return c.svg(DW, DH, 'Board, desktop: Sign in (agent-control-room-plan §6.2 Sign-in, Flow A0)', 'The board\'s start page before sign-in, with Sign in with GitHub; on the right, the same page after a person not on the roster signs in: You\'re not on this control room\'s roster. Ask a maintainer to add you. The wordmark Control room and its line sit above the button on both.')
}

// 12 First run (Ben)
export const desktopFirstRun = (): string => {
  const c = new Canvas('12-desktop-first-run.svg')
  desktopChrome(c, 'Now', { who: 'Cara' })
  pageTitle(c, 'Now')
  const w = 760
  const y0 = TOP + 76
  c.card(PX, y0, w, 330)
  c.text('Get set up', PX + 24, y0 + 38, { size: 18, weight: 650 })
  const items: [string, boolean, string?][] = [
    ['Signed in', true],
    ['Your SSH key is on the roster', true],
    ['Runner up', false, 'crctl runner start'],
    ['Caps set', false, 'crctl caps set --agents 2 --five-hour 60% --weekly 50%'],
  ]
  let y = y0 + 76
  for (const [label, done, cmd] of items) {
    c.tick(PX + 36, y, done)
    c.text(label, PX + 58, y + 5, { size: 15, weight: done ? 400 : 600, fill: done ? C.muted : C.ink })
    if (cmd) { c.code(cmd, PX + 58, y + 16); y += 74 } else y += 44
  }
  return c.svg(DW, DH, 'Board, desktop: First run (agent-control-room-plan §6.2 First run, Flow A1e)', 'Now for Cara, a developer just added to the roster, before her first runner: Get set up, with Signed in and Your SSH key is on the roster ticked, Runner up with the command crctl runner start, and Caps set with crctl caps set --agents 2 --five-hour 60% --weekly 50%, each with a copy mark. Invented example data (§6.0).')
}

// 13 Step drawer
export const desktopStepDrawer = (): string => {
  const c = new Canvas('13-desktop-step-drawer.svg')
  desktopChrome(c, 'Plans')
  dimmedPlan(c)
  const sx = sheet(c, '7.8 Dispatcher', 620)
  c.chip('Checks red (round 1 of 2)', sx + 32, 70, 'red')
  const events: [string, Phase | 'claim' | 'push' | 'red' | 'gate'][] = [
    ['Claimed by agent-5 (Ana) 08:20', 'claim'],
    ['Writing code 08:20–09:10 (50 min)', 'writing'],
    ['Running unit tests 09:10–09:12: 3 failed (packages/core/src/dispatch/claims.test.ts)', 'testing'],
    ['Applying fixes 09:12–09:26 (14 min)', 'fixing'],
    ['Pushed a1b2c3d, 4 files, 09:28', 'push'],
    ['Checks red (round 1 of 2) 09:33: unit tests', 'red'],
    ['Applying fixes since 09:34 (6 min)', 'fixing'],
    ['Not merged: checks red at a1b2c3d; review verdict missing at a1b2c3d', 'gate'],
  ]
  c.text('Timeline', sx + 32, 130, { size: 14, weight: 650 })
  c.text('Newest last.', sx + 32 + tw('Timeline', 14, 650) + 12, 130, { size: 12, fill: C.muted })
  let y = 166
  const lx = sx + 44
  const ys: number[] = []
  for (const [t] of events) {
    ys.push(y)
    const end = c.text(t, lx + 26, y + 5, { size: 14, max: 510, lh: 20, weight: 500 })
    y = end + 36
  }
  c.parts.splice(c.parts.length - events.length, 0, `<line x1="${lx}" y1="${ys[0]}" x2="${lx}" y2="${ys[ys.length - 1]}" stroke="${C.line}" stroke-width="2"/>`)
  events.forEach(([, k], i) => {
    const cy = ys[i]
    if (k === 'claim') c.add(round(lx, cy, 6, `fill="${C.surface}" stroke="${C.accent}" stroke-width="2"`))
    else if (k === 'push') c.add(round(lx, cy, 6, `fill="${C.accent}"`))
    else if (k === 'red') c.rect(lx - 6, cy - 6, 12, 12, { r: 2, fill: C.red })
    else if (k === 'gate') c.add(`<path d="M${lx - 6} ${cy - 6} l12 12 M${lx + 6} ${cy - 6} l-12 12" stroke="${C.ink}" stroke-width="2"/>`)
    else c.dot(lx, cy, k, false, 6)
  })
  return c.svg(DW, DH, 'Board, desktop: Step drawer (agent-control-room-plan §6.2 Step drawer, Flow A2d)', 'The step drawer for 7.8 Dispatcher over a dimmed plan page: Checks red (round 1 of 2); the Timeline, newest last, to 09:40: claimed by agent-5 (Ana) 08:20; writing code 08:20–09:10; unit tests 09:10–09:12 with 3 failed; fixes 09:12–09:26; pushed a1b2c3d at 09:28; checks red at 09:33; applying fixes since 09:34; and Not merged: checks red at a1b2c3d; review verdict missing at a1b2c3d. Invented example data (§6.0).')
}

// 14 Why at risk
export const desktopWhyAtRisk = (): string => {
  const c = new Canvas('14-desktop-why-at-risk.svg')
  desktopChrome(c, 'Plans')
  pageTitle(c, 'Why P0 of Another example plan is at risk')
  c.chip('At risk', PX, TOP + 66, 'amber')
  c.text('Forecast 3 Apr, likely by 10 Apr · Deadline 5 Apr 2030 · Slack 2 working days', PX + c.chipW('At risk') + 12, TOP + 80, { size: 13, fill: C.muted })
  // critical chain
  let y = TOP + 124
  c.text('Critical path', PX, y, { size: 14, weight: 650 })
  y += 14
  const steps: [string, string, Tone][] = [['7.4', 'Merged', 'green'], ['7.5 · PR #57', 'Waiting for a person: security read', 'amber'], ['7.6', 'Blocked by 7.5', 'grey']]
  const bw = 330
  steps.forEach(([id, st, t], i) => {
    const x = PX + i * (bw + 46)
    c.card(x, y, bw, 76, i === 1 ? { stroke: C.amber } : {})
    c.text(id, x + 18, y + 30, { size: 15, weight: 700 })
    c.chip(st, x + 18, y + 42, t)
    if (i < steps.length - 1) c.add(`<path d="M${x + bw + 8} ${y + 38} h28 m-7 -6 l7 6 l-7 6" fill="none" stroke="${C.muted}" stroke-width="1.8"/>`)
  })
  y += 76 + 40
  c.text('40% of the forecast is waiting on people', PX, y, { size: 15, weight: 650 })
  c.bar(PX, y + 14, 520, 0.4, C.amber, 10)
  y += 64
  c.text('Levers', PX, y, { size: 14, weight: 650 })
  y += 12
  const levers = ['Read PR #57 today: forecast 2 Apr, likely by 4 Apr', "Add one agent slot on Ben's machine 1: forecast 3 Apr, likely by 8 Apr", 'Use likely date (10 Apr)']
  const lw = 640
  c.card(PX, y, lw, levers.length * 52)
  levers.forEach((l, i) => {
    const ry = y + i * 52
    if (i) c.line(PX + 16, ry, PX + lw - 16, ry)
    c.fit(l, PX + 20, ry + 31, lw - 60, { size: 14 })
    c.chevron(PX + lw - 28, ry + 26)
  })
  // taking the alert
  const tx = PX + lw + 32
  const tW = RIGHT - tx
  const ty = y - 26
  c.card(tx, ty, tW, 316)
  c.text('Before you take it, choose one:', tx + 20, ty + 30, { size: 14, weight: 650 })
  c.radio(tx + 30, ty + 62, true)
  c.text('Accept the risk until', tx + 48, ty + 67, { size: 14, weight: 600 })
  c.field(tx + 48, ty + 82, 150, '3 Apr 2030')
  c.field(tx + 48, ty + 126, tW - 68, 'Reason', { hint: true })
  c.radio(tx + 30, ty + 190, false)
  c.text('Move deadline', tx + 48, ty + 195, { size: 14 })
  c.radio(tx + 30, ty + 226, false)
  c.text('Read PR #57 today', tx + 48, ty + 231, { size: 14 })
  c.button('Take it', tx + 20, ty + 260, { kind: 'primary', h: 36 })
  return c.svg(DW, DH, 'Board, desktop: Why at risk (agent-control-room-plan §6.2 Why at risk, Flow C5r)', 'Why P0 of Another example plan is at risk: the critical chain 7.4 merged, 7.5 with PR #57 waiting for a person, 7.6 blocked; 40% of the forecast is waiting on people; the levers Read PR #57 today, Add one agent slot on Ben\'s machine 1 and Use likely date (10 Apr), each with its forecast; and the choice on taking the alert: Accept the risk until a date with a reason, Move deadline, or Read PR #57 today, and Take it. Invented example data (§6.0).')
}

// 15 Review session
export const key = (c: Canvas, k: string, label: string, x: number, y: number): number => {
  c.rect(x, y - 16, 24, 24, { r: 5, fill: C.surface, stroke: '#B8BEC7' })
  c.text(k, x + 12, y + 1, { size: 13, weight: 600, anchor: 'middle', family: MONO })
  c.text(label, x + 32, y, { size: 13, fill: C.muted })
  return x + 32 + tw(label, 13) + 22
}

export const desktopReviewSession = (): string => {
  const c = new Canvas('15-desktop-review-session.svg')
  desktopChrome(c, 'Review queue')
  c.text(`1 of 4: ${PR57}`, PX, TOP + 44, { size: 20, weight: 650 })
  c.text('Another example plan · controls · P0 · 50 min', PX, TOP + 70, { size: 13, fill: C.muted })
  const lw = 740
  const y = TOP + 96
  const h = DH - y - 92
  c.card(PX, y, lw, h)
  c.text('Diff', PX + 20, y + 32, { size: 14, weight: 650 })
  c.text('+212 −40 in 6 files', PX + 20, y + 58, { size: 13, fill: C.muted })
  c.text('View diff', PX + lw - 20, y + 58, { size: 13, weight: 600, fill: C.accent, anchor: 'end' })
  for (let i = 0; i < 6; i++) {
    const ry = y + 84 + i * 40
    c.line(PX + 20, ry, PX + lw - 20, ry)
    c.rect(PX + 20, ry + 14, 200 + ((i * 53) % 160), 10, { r: 5, fill: C.greySoft })
    c.rect(PX + lw - 120, ry + 14, 40 + ((i * 17) % 40), 10, { r: 5, fill: C.greenSoft })
    c.rect(PX + lw - 70, ry + 14, 10 + ((i * 11) % 30), 10, { r: 5, fill: C.redSoft })
  }
  c.text('Open on GitHub', PX + 20, y + h - 24, { size: 13, weight: 600, fill: C.accent })
  const rx = PX + lw + 32
  const rw = RIGHT - rx
  c.card(rx, y, rw, h)
  c.button('Read on GitHub', rx + 20, y + 20, { kind: 'primary', h: 44, size: 15, w: rw - 40 })
  c.button('Hold step', rx + 20, y + 74, { h: 40, size: 14, w: rw - 40 })
  const hw = (rw - 48) / 2
  c.button("I'll take it", rx + 20, y + 124, { h: 40, size: 14, w: hw })
  c.button('Snooze 1 hour', rx + 28 + hw, y + 124, { h: 40, size: 14, w: hw })
  let fy = y + 200
  for (const [t, col, wgt] of [['Slack 2 working days', C.ink, 600], ['Costs P0 ~1.5 days per day waiting', C.ink, 400], ['~10 min', C.muted, 400], [BECOMES, C.amber, 600]] as [string, string, number][]) {
    c.fit(t, rx + 20, fy, rw - 40, { size: 13, fill: col, weight: wgt })
    fy += 24
  }
  c.line(rx + 20, y + h - 64, rx + rw - 20, y + h - 64)
  c.fit('Next: 4 decisions to accept or reject.', rx + 20, y + h - 30, rw - 40, { size: 14, weight: 600, fill: C.muted })
  let kx = PX
  const ky = DH - 40
  for (const [k, l] of [['j', 'next'], ['k', 'previous'], ['a', 'the primary action'], ['h', 'hold'], ['o', 'open on GitHub'], ['t', 'take'], ['s', 'snooze'], ['?', 'help']]) kx = key(c, k, l, kx, ky)
  return c.svg(DW, DH, 'Board, desktop: Review session (agent-control-room-plan §6.2 Review session, Flow C4s)', 'The review session at item 1 of 4, PR #57: the diff on the left; on the right Read on GitHub as the primary, Hold step, I\'ll take it and Snooze 1 hour, the slack, cost per day, read time and Becomes urgent tomorrow 10:00, and Next: 4 decisions to accept or reject.; the diff stat +212 −40 in 6 files with View diff; along the bottom the keys j, k, a, h, o, t, s and ?. Invented example data (§6.0).')
}

// 16 Notifications
export const desktopNotifications = (): string => {
  const c = new Canvas('16-desktop-notifications.svg')
  desktopChrome(c, 'Notifications')
  pageTitle(c, 'Notifications')
  const w = 760
  let y = TOP + 76
  c.card(PX, y, w, 268)
  const cols = ['Board', 'Web push', 'Digest', 'Signal']
  const cx0 = PX + 280
  const cs = 110
  cols.forEach((h, i) => c.text(h, cx0 + i * cs + 18, y + 32, { size: 13, weight: 650, fill: C.muted, anchor: 'middle' }))
  const rows: [string, boolean[], boolean[]][] = [
    ['Urgent', [true, true, false, true], [true, false, false, false]],
    ['Waiting for you', [true, false, true, false], [true, false, false, true]],
    ['At risk', [true, true, false, false], [true, false, false, true]],
    ['Milestones', [true, false, false, false], [true, false, false, true]],
    ['Notices', [true, false, true, false], [true, false, false, true]],
  ]
  rows.forEach(([label, on, special], r) => {
    const ry = y + 52 + r * 42
    c.line(PX + 16, ry, PX + w - 16, ry)
    c.text(label, PX + 24, ry + 27, { size: 14, weight: 600 })
    on.forEach((v, i) => {
      const sx = cx0 + i * cs
      if (i === 3 && special[3]) { c.text('—', sx + 18, ry + 27, { size: 14, fill: C.faint, anchor: 'middle' }); return }
      c.switch(sx, ry + 11, v, i === 0 && special[0])
    })
  })
  y += 268 + 22
  c.card(PX, y, w, 300)
  c.text('Quiet hours', PX + 24, y + 34, { size: 14, weight: 650 })
  c.field(PX + 180, y + 12, 90, '22:00')
  c.text('to', PX + 284, y + 35, { size: 14, fill: C.muted })
  c.field(PX + 310, y + 12, 90, '07:00')
  c.text('Quiet days', PX + 24, y + 82, { size: 14, weight: 650 })
  let dx = PX + 180
  for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) dx = c.pill(d, dx, y + 62, d === 'Sat' || d === 'Sun') + 6
  c.text('During quiet hours, still notify me for:', PX + 24, y + 132, { size: 14, weight: 650 })
  let ox = PX + 34
  for (const [l, on] of [['Urgent items I own', true], ['Any urgent item', false], ['Nothing', false]] as [string, boolean][]) {
    c.radio(ox, y + 160, on)
    c.text(l, ox + 18, y + 165, { size: 14, weight: on ? 600 : 400 })
    ox += 18 + tw(l, 14, on ? 600 : 400) + 36
  }
  c.text('Digest at', PX + 24, y + 216, { size: 14, weight: 650 })
  c.field(PX + 180, y + 194, 90, '09:00')
  c.field(PX + 284, y + 194, 90, '15:00')
  c.text('Mute live announcements', PX + 24, y + 270, { size: 14, weight: 650 })
  c.switch(PX + 250, y + 255, false)
  y += 300 + 22
  c.button('Save', PX, y, { kind: 'primary', h: 38, size: 14 })
  return c.svg(DW, DH, 'Board, desktop: Notifications (agent-control-room-plan §6.2 Notifications, Flow C7)', 'Ana\'s notification settings: a switch per class and channel (Urgent: board, web push, Signal; Waiting for you: board, digest; At risk: board, web push; Milestones: board; Notices: board, digest); quiet hours 22:00 to 07:00 on Sat and Sun; During quiet hours, still notify me for: Urgent items I own; digest at 09:00 and 15:00; Mute live announcements off; Save. Invented example data (§6.0).')
}

// 17 Reassign
export const desktopReassign = (): string => {
  const c = new Canvas('17-desktop-reassign.svg')
  desktopChrome(c, 'Plans')
  dimmedPlan(c)
  const sx = sheet(c, 'Reassign 7.8')
  c.text('To', sx + 32, 104, { size: 14, weight: 650 })
  const opts: [string, boolean, boolean][] = [
    ['Any free agent', true, false],
    ["Ana's machine 2 · 1 free slot · 5-hour window 35% · prefers controls", false, false],
    ["Ben's machine 1 · 1 free slot · 5-hour window 92% · prefers board", false, false],
  ]
  let y = 120
  const w = DW - 32 - sx - 32
  for (const [l, on, dis] of opts) {
    const lines = wrap(l, w - 64, 14, on ? 600 : 400)
    const h = 30 + lines.length * 20
    c.rect(sx + 32, y, w, h, { r: 10, fill: on ? C.accentSoft : C.surface, stroke: on ? C.accent : C.line, sw: on ? 1.5 : 1 })
    c.radio(sx + 56, y + h / 2, on, dis)
    c.text(l, sx + 76, y + 25 + (lines.length === 1 ? 0 : -2), { size: 14, weight: on ? 600 : 400, fill: dis ? C.faint : C.ink, max: w - 64, lh: 20 })
    y += h + 10
  }
  y += 16
  c.button('Reassign', sx + 32, y, { kind: 'primary', h: 38, size: 14 })
  c.text('The current agent pauses and hands off first.', sx + 32, y + 66, { size: 13, fill: C.muted })
  return c.svg(DW, DH, 'Board, desktop: Reassign (agent-control-room-plan §6.2 Confirmations, Flow B5)', 'The Reassign 7.8 sheet over a dimmed plan page: To: Any free agent (selected), Ana\'s machine 2 · 1 free slot · 5-hour window 35% · prefers controls, Ben\'s machine 1 · 1 free slot · 5-hour window 92% · prefers board; Reassign; The current agent pauses and hands off first. Invented example data (§6.0).')
}

// 18 Agents and runners
export const desktopAgentsRunners = (): string => {
  const c = new Canvas('18-desktop-agents-runners.svg')
  desktopChrome(c, 'Agents')
  pageTitle(c, 'Agents')
  c.toggle(PX + tw('Agents', 24, 650) + 20, TOP + 22, 'All')
  const groups: [string, Agent[]][] = [["Ana's machine 1", [A3, A5]], ["Ana's machine 2", [A9]], ["Ben's machine 1", [A7]]]
  const cw = (PW - 3 * 16) / 4
  let i = 0
  let bottom = 0
  for (const [runner, agents] of groups) {
    const gx = PX + i * (cw + 16)
    c.text(runner, gx, TOP + 84, { size: 13, weight: 650, fill: C.muted })
    for (const a of agents) {
      bottom = Math.max(bottom, agentCard(c, a, PX + i * (cw + 16), TOP + 96, cw))
      i++
    }
  }
  let y = bottom + 50
  c.text('Runners', PX, y, { size: 20, weight: 650 })
  c.text('Capacity: 4 of 6 slots in use · 2 free', PX + 110, y, { size: 14, fill: C.muted, weight: 600 })
  y += 16
  const rows: [string, string, string, string][] = [
    ["Ana's machine 1", 'Up', '2 of 2 agents', '5-hour window 35% · week 22%'],
    ["Ana's machine 2", 'Up', '1 of 2 agents', '5-hour window 35% · week 22%'],
    ["Ben's machine 1", 'Up', '1 of 2 agents', '5-hour window 92% · week 40%'],
  ]
  c.card(PX, y, PW, rows.length * 52)
  rows.forEach(([n, st, cnt, use], r) => {
    const ry = y + r * 52
    if (r) c.line(PX + 16, ry, PX + PW - 16, ry)
    c.text(n, PX + 20, ry + 32, { size: 14, weight: 650 })
    c.chip(st, PX + 260, ry + 14, 'green')
    c.text(cnt, PX + 380, ry + 32, { size: 14 })
    c.text(use, PX + 540, ry + 32, { size: 14, fill: use.includes('92') ? C.amber : C.muted, weight: use.includes('92') ? 600 : 400 })
  })
  return c.svg(DW, DH, 'Board, desktop: Agents and runners (agent-control-room-plan §6.2 Agents, Runners, Flow A6)', 'Agents with All selected: agent-3 and agent-5 on Ana\'s machine 1, agent-9 (paused by Ben, with its invitation limits) on Ana\'s machine 2, agent-7 on Ben\'s machine 1, each with its controls; and Runners with the capacity line Capacity: 4 of 6 slots in use · 2 free and one row per runner with its state, agents and usage windows. Invented example data (§6.0).')
}

// 20 Alert detail, phone
export const phoneAlert = (): string => {
  const c = new Canvas('20-phone-alert.svg')
  phoneTop(c, 'Now')
  const w = MW - 2 * M
  const x = M
  let y = 108
  const top = y
  const ix = x + 18
  const iw = w - 36
  y = c.text(Q76.subject, ix, y + 26, { size: 15, weight: 600, max: iw, lh: 20 })
  y = c.text(Q76.why, ix, y + 21, { size: 14 })
  y = c.text(Q76.rec, ix, y + 20, { size: 14, fill: C.muted, max: iw, lh: 19 })
  y += 12
  const boxTop = y
  const dx = ix + 8
  const dw = iw - 16
  let d = c.text('7.6 Room port', dx, y + 22, { size: 14, weight: 650 })
  d = c.text("The plan keeps the old /v0 endpoint until P2, but 7.6's acceptance removes it. Removing it now breaks clients still on /v0.", dx, d + 20, { size: 12, max: dw, lh: 16 })
  const list = (label: string, items: string[], yy: number): number => {
    c.text(label, dx, yy, { size: 12, weight: 650, fill: C.muted })
    items.forEach((t, k) => c.fit(t, dx + 42, yy + k * 16, dw - 42, { size: 12 }))
    return yy + (items.length - 1) * 16
  }
  d = list('Done', ['Room port interface and stand-in written', 'Unit tests pass'], d + 22)
  d = list('Next', ['Keep or remove the /v0 route', 'Open the PR'], d + 20)
  d = c.text('Plan section 7.6 · Branch wip/example-plan/7.6 · Handoff note', dx, d + 22, { size: 12, weight: 600, fill: C.accent, max: dw, lh: 16 })
  d = c.text('Raised 09:15 · pushed to Ana 09:15 · Ana took it 09:20', dx, d + 22, { size: 12, fill: C.muted, max: dw, lh: 16 })
  const boxH = d + 12 - boxTop
  c.parts.splice(c.parts.findIndex((p) => p.includes('7.6 Room port')), 0, `<rect x="${ix - 4}" y="${boxTop}" width="${iw + 8}" height="${boxH}" rx="8" fill="${C.greySoft}"/>`)
  y = boxTop + boxH + 12
  c.button('Accept assumption', ix, y, { kind: 'primary', h: 44, size: 15, w: iw })
  y += 50
  const half = (iw - 6) / 2
  c.button('Hold step', ix, y, { h: 44, size: 14, w: half })
  c.button('Reassign', ix + half + 6, y, { h: 44, size: 14, w: half })
  y += 50
  c.button('Hand to Ben', ix, y, { h: 44, size: 14, w: half })
  c.button('Open', ix + half + 6, y, { kind: 'quiet', h: 44, size: 14, w: half })
  y += 50
  const bx = c.button('Snooze 1 hour', ix, y, { h: 44, size: 13 }) + 6
  c.button('Snooze until tomorrow 09:00', bx, y, { h: 44, size: 13, w: ix + iw - bx })
  y += 44 + 22
  c.text(Q76.meta, ix, y, { size: 13, fill: C.muted })
  c.text(Q76.owner, ix + iw, y, { size: 13, weight: 600, fill: C.green, anchor: 'end' })
  y += 14
  // the card frame, drawn under its content
  const frame = new Canvas('frame')
  frame.card(x, top, w, y - top, { left: C.red })
  const at = c.parts.findIndex((p) => p.includes(esc(Q76.subject).slice(0, 20)))
  c.parts.splice(at, 0, ...frame.parts)
  phoneBottom(c, 'Now')
  return c.svg(MW, MH, 'Board, phone: an alert expanded (agent-control-room-plan §6.2 Alert detail, Flow C2a)', 'The step 7.6 alert expanded in place: subject, why, recommendation; the detail with the step title 7.6 Room port, the question\'s context, the handoff\'s Done and Next, links, and the history Raised 09:15 · pushed to Ana 09:15 · Ana took it 09:20; Accept assumption first and primary, Hold step, Reassign, Hand to Ben, Open and the snooze choices as 44 px buttons; and Ana has it. Invented example data (§6.0).')
}

// ======================================================================================================
export const SCREENS: [string, () => string][] = [
  ['01-desktop-plans.svg', desktopPlans],
  ['02-desktop-plan.svg', desktopPlan],
  ['03-desktop-now.svg', desktopNow],
  ['04-desktop-deadlines.svg', desktopDeadlines],
  ['05-desktop-review-queue.svg', desktopQueue],
  ['06-desktop-people-room.svg', desktopPeople],
  ['07-phone-now.svg', phoneNow],
  ['08-phone-pause-all.svg', phonePause],
  ['09-phone-agent.svg', phoneStop],
  ['10-phone-not-live.svg', phoneNotLive],
  ['11-desktop-sign-in.svg', desktopSignIn],
  ['12-desktop-first-run.svg', desktopFirstRun],
  ['13-desktop-step-drawer.svg', desktopStepDrawer],
  ['14-desktop-why-at-risk.svg', desktopWhyAtRisk],
  ['15-desktop-review-session.svg', desktopReviewSession],
  ['16-desktop-notifications.svg', desktopNotifications],
  ['17-desktop-reassign.svg', desktopReassign],
  ['18-desktop-agents-runners.svg', desktopAgentsRunners],
  ['20-phone-alert.svg', phoneAlert],
]

// The frames added on 2026-12-22 (collab-*.ts) are drawn with the helpers above, so they import this file. They are
// loaded only when this file runs, once it has finished loading (not awaited here: that would wait on itself).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void import('./collab-screens.ts').then(({ COLLAB }) => {
    const dir = path.dirname(fileURLToPath(import.meta.url))
    for (const [file, draw] of [...SCREENS, ...COLLAB]) {
      const svg = draw()
      if (/<style|<script|foreignObject|xlink:href|href=/i.test(svg)) throw new Error(`${file}: uses a feature outside the SVG 1.1 presentation subset`)
      fs.writeFileSync(path.join(dir, file), svg)
      console.log(path.join(dir, file))
    }
  })
}
