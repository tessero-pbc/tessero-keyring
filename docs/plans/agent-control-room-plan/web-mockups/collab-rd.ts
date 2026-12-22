// New board, Keyring and terminal frames for agent-control-room-plan.md: the answers to the remaining questions
// (decisions.json, numbered as there), drawn by UI-UX on 2026-12-22 and taken in with Alberto's decisions of that day
// (2026-12-22-al.md). Board frames (wr-) use web-mockups.ts's own helpers; Keyring frames (kr-) use the mockup kit;
// terminal output (tr-) is a small monospace panel. Nothing here writes a file: web-mockups.ts and ../mockups/mockups.ts
// import WEB and KEYRING and write them under the names in collab-screens.ts.
import {
  A3, A5, A9, C, Canvas, DH, DW, M, MH, MONO, MW, PW, PX, RIGHT, TOP, alertCard, desktopChrome, desktopReviewSession, dimmedPlan, esc,
  key, pageTitle, phoneBottom, phoneTop, round, sectionHead, sheet, subHead, tone, tw, wordmark, wrap, type AlertCard, type Phase, type Tone,
} from './web-mockups.ts'
import { CONTENT_W, CONTENT_X, HEADER_BOTTOM, render, textWidth, wrap as kwrap, type Mockup, type Screen } from '../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../scripts/plans/mockup-kit/tokens.ts'

const out: [string, () => string][] = []
const put = (file: string, svg: string): void => { out.push([file, () => svg]) }
const T = (n: number, what: string): string => `PROPOSED drawing · decision ${n}: ${what} (control room; recommended answer to a gap)`
const D = (desc: string): string => `PROPOSED, not one of the plan's pictures. ${desc} Invented example data (§6.0).`

const desk = (file: string, n: number, what: string, desc: string, draw: (c: Canvas) => void): void => {
  const c = new Canvas(file)
  draw(c)
  put(file, c.svg(DW, DH, T(n, what), D(desc)))
}
const phone = (file: string, n: number, what: string, desc: string, draw: (c: Canvas) => void): void => {
  const c = new Canvas(file)
  draw(c)
  put(file, c.svg(MW, MH, T(n, what), D(desc)))
}
/** One of the plan's own web screens with a new state drawn over it, retitled as PROPOSED. */
const overlay = (file: string, base: string, n: number, what: string, desc: string, draw: (c: Canvas) => void): void => {
  const c = new Canvas(file)
  draw(c)
  put(file, base
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(T(n, what))}</title>`)
    .replace(/<desc>[\s\S]*?<\/desc>/, `<desc>${esc(D(desc))}</desc>`)
    .replace('</svg>', `${c.parts.map((p) => `  ${p}`).join('\n')}\n</svg>`))
}

// ---------------------------------------------------------------- web pieces
/** A dashed annotation box (not part of the screen): another moment of the same frame. */
const inset = (c: Canvas, x: number, y: number, w: number, h: number, label: string): void => {
  c.rect(x, y, w, h, { r: 10, fill: C.surface, stroke: C.faint, dash: '5 4' })
  c.text(label, x + 14, y + 20, { size: 11, weight: 600, fill: C.faint })
}
/** A message kept until dismissed (refused), red, with its close mark. Returns its bottom. */
const kept = (c: Canvas, text: string, x: number, y: number, w: number, size = 13): number => {
  const lh = Math.round(size * 1.4)
  const n = wrap(text, w - 64, size, 600).length
  const h = 24 + n * lh
  c.rect(x, y, w, h, { r: 8, fill: C.redSoft, stroke: '#F1C5C0' })
  c.text(text, x + 16, y + 12 + size, { size, weight: 600, fill: C.red, max: w - 64, lh })
  c.close(x + w - 22, y + h / 2)
  return y + h
}
/** Grey bars for content the frame is not about. */
const bars = (c: Canvas, x: number, y: number, ws: number[]): void => { ws.forEach((w, i) => c.rect(x, y + i * 18, w, 10, { r: 5, fill: C.greySoft })) }

interface GRow { indent: number; label: string; count: string; frac: number; open?: boolean; dots: Phase[]; state?: string; stateTone?: string }
/** The plan page's graph card (web 02's rows). Returns its bottom. */
const graph = (c: Canvas, x: number, y: number, w: number, rows: GRow[], stateX = 260): number => {
  const ROW = 34
  const h = 58 + rows.length * ROW + 8
  c.card(x, y, w, h)
  let bx = c.button('Fold all', x + 16, y + 14, { h: 28, size: 12 }) + 8
  bx = c.button('Open all', bx, y + 14, { h: 28, size: 12 }) + 8
  c.button('Critical path only', bx, y + 14, { h: 28, size: 12 })
  let ry = y + 58
  for (const r of rows) {
    const ix = x + 18 + r.indent * 22
    c.line(x + 1, ry, x + w - 1, ry)
    const mid = ry + ROW / 2
    if (r.indent < 2) c.chevron(ix + 4, mid, r.open ? 'down' : 'right')
    else c.chevron(ix + 4, mid, 'right', C.faint)
    c.fit(r.label, ix + 18, mid + 5, stateX - 20 - (ix + 18 - x), { size: 13, weight: r.indent === 0 ? 700 : r.indent === 1 ? 600 : 400 })
    if (r.state) c.fit(r.state, x + stateX, mid + 5, w - stateX - 190, { size: 12, weight: 600, fill: r.stateTone ?? C.ink })
    const countX = x + w - 160
    c.text(r.count, countX, mid + 5, { size: 12, fill: C.muted })
    c.bar(countX + 44, mid - 3, 60, r.frac, r.frac === 1 ? C.green : C.accent)
    r.dots.forEach((d, i) => c.dot(x + w - 26 - i * 16, mid, d, false, 5))
    ry += ROW
  }
  return y + h
}

/** The "Since you last looked" strip with one notice row (y's noticeRow layout). Returns its bottom. */
const sinceWithNotice = (c: Canvas, x: number, y: number, w: number, counts: string, subject: string, why: string | undefined, buttons: [string, 'primary' | 'secondary' | 'quiet'][]): number => {
  const h = 74 + (why ? 70 : 52)
  c.card(x, y, w, h, { fill: C.accentSoft, stroke: '#D5DDF8' })
  c.chevron(x + 22, y + 22, 'down', C.accent)
  c.text('Since you last looked (14 h)', x + 36, y + 27, { size: 14, weight: 650, fill: C.accent })
  c.fit(counts, x + 20, y + 49, w - 40, { size: 13 })
  const yy = y + 65
  c.line(x + 16, yy, x + w - 16, yy, '#D5DDF8')
  c.text('Notice', x + 20, yy + 22, { size: 11, weight: 650, fill: C.muted })
  c.fit(subject, x + 20, yy + 42, w - 300, { size: 14, weight: 600 })
  if (why) c.fit(why, x + 20, yy + 62, w - 300, { size: 13, fill: C.muted })
  let bx = x + w - 20 - buttons.reduce((s, [b]) => s + c.btnW(b) + 8, -8)
  for (const [b, k] of buttons) bx = c.button(b, bx, yy + 26, { kind: k }) + 8
  return y + h
}

/** A pseudo QR code (a picture of a code, not a real one), as x/draw.ts draws it. */
const qr = (c: Canvas, x: number, y: number, size: number): void => {
  const n = 25
  const m = size / n
  c.rect(x - 10, y - 10, size + 20, size + 20, { r: 8, fill: C.surface, stroke: C.line })
  let seed = 7
  const rnd = (): number => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  const finder = (i: number, j: number): boolean => (i < 8 && j < 8) || (i < 8 && j > n - 9) || (i > n - 9 && j < 8)
  const cells: string[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!finder(i, j) && rnd() > 0.55) cells.push(`M${(x + j * m).toFixed(1)} ${(y + i * m).toFixed(1)}h${m.toFixed(1)}v${m.toFixed(1)}h-${m.toFixed(1)}z`)
  c.add(`<path d="${cells.join('')}" fill="${C.ink}"/>`)
  for (const [i, j] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    c.rect(x + j * m, y + i * m, 7 * m, 7 * m, { fill: C.ink })
    c.rect(x + (j + 1) * m, y + (i + 1) * m, 5 * m, 5 * m, { fill: C.surface })
    c.rect(x + (j + 2) * m, y + (i + 2) * m, 3 * m, 3 * m, { fill: C.ink })
  }
}

// ---------------------------------------------------------------- terminal panels
const TW = 980
const termPanel = (file: string, n: number, what: string, desc: string, lines: [string, 'cmd' | 'out' | 'note' | 'gap'][]): void => {
  const size = 14
  const lh = 24
  const rows = lines.length
  const h = 56 + rows * lh + 24
  const parts: string[] = []
  parts.push(`<rect width="${TW}" height="${h}" rx="12" fill="#1D2330"/>`)
  ;['#E5534B', '#E0A32E', '#46A758'].forEach((col, i) => parts.push(round(24 + i * 18, 22, 6, `fill="${col}"`)))
  parts.push(`<text x="${TW / 2}" y="27" font-size="12" fill="#98A2B3" text-anchor="middle">terminal · PROPOSED output</text>`)
  let y = 64
  for (const [t, k] of lines) {
    if (k !== 'gap') {
      const max = TW - 48
      if (t.length * size * 0.61 > max) throw new Error(`${file}: terminal line too long: ${t}`)
      const fill = k === 'cmd' ? '#E6EDF3' : k === 'note' ? '#8B949E' : '#F0C987'
      const shown = k === 'cmd' ? `$ ${t}` : t
      parts.push(`<text x="24" y="${y}" font-family="${MONO}" font-size="${size}"${k === 'note' ? ' font-style="italic"' : ''} fill="${fill}">${esc(shown)}</text>`)
    }
    y += lh
  }
  put(file, [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${h}" viewBox="0 0 ${TW} ${h}" font-family="${MONO}">`,
    `  <title>${esc(T(n, what))}</title>`,
    `  <desc>${esc(D(desc))}</desc>`,
    '  <!-- generated by web-mockups.ts; edit the generator, not this file -->',
    ...parts.map((p) => `  ${p}`),
    '</svg>', '',
  ].join('\n'))
}

// ================================================================ web frames

// 1 and 3 · US-1, US-4: P0 Plans cards with a forecast per tier, and "No forecast yet"
desk('wr-01-p0-plans-forecast.svg', 1, 'P0 Plans cards with "Forecast <date> at the current pace" per tier, and "No forecast yet" (decisions 1 and 3)',
  'Plans in P0: each card lists its tiers, each with its bar, "<merged> of <total> steps" and, under it, "Forecast <date> at the current pace" (the plan\'s P0 words, §6.2), with no deadline and no status chip until P1; a built tier keeps "Built" and "P0 built: demo due". Third example plan has no merged step to measure a pace from, so its tier reads "No forecast yet" (PROPOSED words). The dates are §6.0\'s p50 forecasts. Layout PROPOSED.',
  (c) => {
    desktopChrome(c, 'Plans')
    pageTitle(c, 'Plans')
    type TierP = { t: string; m: number; n: number; fc: string; built?: boolean }
    const plans: { name: string; tiers: TierP[]; need: string; working: string; dots: Phase[]; gate?: string }[] = [
      { name: 'Another example plan', tiers: [{ t: 'P0', m: 4, n: 6, fc: 'Forecast 3 Apr at the current pace' }, { t: 'P1', m: 0, n: 8, fc: 'Forecast 24 Apr at the current pace' }], need: '2 need a person', working: '1 agent working', dots: ['writing'] },
      { name: 'Example plan', tiers: [{ t: 'P0', m: 5, n: 5, fc: 'P0 built: demo due', built: true }, { t: 'P1', m: 5, n: 9, fc: 'Forecast 8 Apr at the current pace' }, { t: 'P2', m: 0, n: 7, fc: 'Forecast 20 May at the current pace' }], need: '3 need a person', working: '2 agents working', dots: ['waiting', 'fixing', 'paused'] },
      { name: 'Third example plan', tiers: [{ t: 'P0', m: 0, n: 5, fc: 'No forecast yet' }], need: '1 needs a person', working: 'No agents working', dots: [], gate: 'Planning gate pending' },
    ]
    const cw = (PW - 2 * 24) / 3
    const ch = 400
    plans.forEach((p, i) => {
      const x = PX + i * (cw + 24)
      const y = TOP + 76
      c.card(x, y, cw, ch)
      c.fit(p.name, x + 24, y + 38, cw - 48, { size: 18, weight: 650 })
      if (p.gate) c.text(p.gate, x + 24, y + 64, { size: 14, weight: 600, fill: C.muted })
      let ty = y + (p.gate ? 104 : 84)
      for (const t of p.tiers) {
        c.text(t.t, x + 24, ty, { size: 13, weight: 700 })
        c.text(`${t.m} of ${t.n} steps`, x + 52, ty, { size: 13, fill: C.muted })
        if (t.built) c.chip('Built', x + cw - 24 - c.chipW('Built'), ty - 15, tone('Built'))
        c.bar(x + 24, ty + 10, cw - 48, t.m / t.n, t.m === t.n ? C.green : C.accent)
        const none = t.fc === 'No forecast yet'
        c.fit(t.fc, x + 24, ty + 36, cw - 48, { size: 12, weight: t.built || none ? 600 : 400, fill: t.built ? C.green : none ? C.muted : C.ink })
        ty += 70
      }
      const ly = y + ch - 36
      c.line(x + 24, ly - 30, x + cw - 24, ly - 30)
      c.text(p.need, x + 24, ly, { size: 13, weight: 600, fill: C.accent })
      c.line(x + 24, ly + 3, x + 24 + tw(p.need, 13, 600), ly + 3, C.accent)
      let wx = x + 24 + tw(p.need, 13, 600) + 24
      p.dots.forEach((d) => { c.dot(wx + 4, ly - 5, d, false, 4.5); wx += 13 })
      c.text(p.working, wx + 6, ly, { size: 13, fill: C.muted })
    })
    c.text('In P0 there are no deadlines, so no headline, status chip or trend; from P1 the cards are web 01\'s.', PX, TOP + 520, { size: 13, fill: C.faint })
  })

// 2 · US-2: Agents, Mine, empty
desk('wr-02-agents-mine-empty.svg', 2, 'Agents on "Mine" with no agents of mine',
  'The board\'s Agents page on "Mine" for a person with no agents yet (Cara, a developer just added, as in web 12): the crctl line reused word for word, "No agents of yours yet. Start a runner: crctl runner start" (§6.4), with the command in a code box. The same line is the empty state of Now\'s "Agents" section on "Mine". Placement PROPOSED.',
  (c) => {
    desktopChrome(c, 'Agents', { who: 'Cara' })
    pageTitle(c, 'Agents')
    c.toggle(PX + tw('Agents', 24, 650) + 20, TOP + 22, 'Mine')
    c.card(PX, TOP + 76, 760, 110)
    c.text('No agents of yours yet. Start a runner:', PX + 24, TOP + 120, { size: 15 })
    c.code('crctl runner start', PX + 24, TOP + 136)
  })

// 9 · US-12: a stop from the fence alert resolves it
phone('wr-09-fence-alert-resolved.svg', 9, 'the fence-refused alert resolved by the stop sent from it',
  'Ana opens agent-7\'s fence-refused alert from a link after Ben stopped agent-7 from it: the alert is resolved by that stop, in the plan\'s form "Resolved <time> by <person>: <action>" (§6.2 "Alerts after acting"), with the action named as the Stop sheet\'s option. Its history line follows §6.2\'s "Alert detail". The times 09:31, 09:32 and 09:48 are PROPOSED values; that the stop resolves the alert is the recommended rule.',
  (c) => {
    phoneTop(c, 'Now')
    const w = MW - 2 * M
    let y = 124
    subHead(c, 'Team (owned by others)', M, y)
    y += 10
    const h = 300
    c.card(M, y, w, h, { left: C.green })
    let yy = c.text('agent-7 tried to push to main and was stopped.', M + 20, y + 30, { size: 15, weight: 600, max: w - 40, lh: 21 })
    yy = c.text('Stop and hold keeps the step from another agent.', M + 20, yy + 24, { size: 14, max: w - 40, lh: 20 })
    const res = 'Resolved 09:48 by Ben: Stop and hold the step'
    const rl = wrap(res, w - 56, 13, 650).length
    c.rect(M + 16, yy + 16, w - 32, 22 + rl * 18, { r: 8, fill: C.greenSoft })
    c.text(res, M + 28, yy + 40, { size: 13, weight: 650, fill: C.green, max: w - 56, lh: 18 })
    yy += 38 + rl * 18 + 26
    yy = c.text('Raised 09:31 · pushed to Ben 09:31 · Ben took it 09:32', M + 20, yy, { size: 12, fill: C.muted, max: w - 40, lh: 17 })
    c.text('Another example plan · P0', M + 20, yy + 24, { size: 12, fill: C.muted })
    c.button('Open', M + 20, y + h - 52, { kind: 'quiet', h: 40, size: 14 })
    phoneBottom(c, 'Now')
  })

// 11 · US-16: a runner at its own cap, and the caps on the row
desk('wr-11-runners-at-cap.svg', 11, 'Runners: a set cap on the usage line, and the state "At its cap until <time>: no new jobs"',
  'Runners with §6.0\'s three machines. A runner with a usage cap set shows it on its usage line in §6.0\'s own form, "(cap 95%)". Inset: the state once the window reaches its cap, "At its cap until 14:00: no new jobs" (PROPOSED words; 14:00 is §6.0\'s reset time), beside the plan\'s "Usage limit until <time>", which stays for the account\'s own limit. Agents already running carry on; the runner takes no new job until the window resets.',
  (c) => {
    desktopChrome(c, 'Runners')
    pageTitle(c, 'Runners')
    c.fit('Capacity: 4 of 6 slots in use · 2 free', PX + 130, TOP + 42, 600, { size: 14, fill: C.muted, weight: 600 })
    type RR = [string, string, Tone, string, string, boolean]
    const row = (r: RR, y: number, k: number): void => {
      const [name, st, t, cnt, use, warn] = r
      if (k) c.line(PX + 16, y, PX + PW - 16, y)
      c.text(name, PX + 20, y + 32, { size: 14, weight: 650 })
      const e = c.chip(st, PX + 200, y + 14, t)
      const cx = Math.max(PX + 360, e + 24)
      c.text(cnt, cx, y + 32, { size: 14 })
      c.text(use, cx + 130, y + 32, { size: 14, fill: warn ? C.amber : C.muted, weight: warn ? 600 : 400 })
    }
    const rows: RR[] = [
      ["Ana's machine 1", 'Up', 'green', '2 of 2 agents', '5-hour window 35% · week 22%', false],
      ["Ana's machine 2", 'Up', 'green', '1 of 2 agents', '5-hour window 35% · week 22%', false],
      ["Ben's machine 1", 'Up', 'green', '1 of 2 agents', '5-hour window 92% (cap 95%) · week 40%', true],
    ]
    const y0 = TOP + 76
    c.card(PX, y0, PW, rows.length * 52)
    rows.forEach((r, k) => row(r, y0 + k * 52, k))
    const iy = y0 + rows.length * 52 + 40
    inset(c, PX, iy, PW, 96, 'Later, when Ben\'s machine 1 reaches its cap (PROPOSED state)')
    c.card(PX + 16, iy + 32, PW - 32, 52)
    const sub = new Canvas('sub')
    ;(() => {
      const y = iy + 32
      sub.text("Ben's machine 1", PX + 36, y + 32, { size: 14, weight: 650 })
      const e = sub.chip('At its cap until 14:00: no new jobs', PX + 200, y + 14, 'amber')
      sub.text('1 of 2 agents', e + 24, y + 32, { size: 14 })
      sub.text('5-hour window 95% (cap 95%) · week 41%', e + 154, y + 32, { size: 14, fill: C.amber, weight: 600 })
    })()
    c.add(...sub.parts)
    c.text('"Usage limit until <time>" stays for the account\'s own limit; "At its cap" is the person\'s own cap (crctl caps set).', PX, iy + 130, { size: 13, fill: C.faint })
  })

// 12 · US-17: a handoff for machine strain
desk('wr-12-handoff-machine-strained.svg', 12, 'the handoff notice for machine strain, "(machine strained)"',
  'The receiving developer\'s "Since you last looked" with the handoff-received notice (§6.5) for a step moved off a strained machine: "Took over 7.3 from Ben\'s machine 1 (machine strained)." The words "machine strained" fill the plan\'s "(<why>)" (PROPOSED); the usage-limit form stays "(usage limit until <time>)". The notice row layout is the one drawn for the usage-limit handoff (y set). The counts line is PROPOSED for this moment.',
  (c) => {
    desktopChrome(c, 'Now')
    pageTitle(c, 'Now')
    const y = sinceWithNotice(c, PX, TOP + 64, PW, '1 handoff', 'Took over 7.3 from Ben\'s machine 1 (machine strained).', undefined, [['Open step', 'primary']]) + 30
    sectionHead(c, 'Urgent', PX, y + 18, 'red')
    bars(c, PX, y + 40, [520, 380])
  })

// 15 · US-21: the deadline preview while computing, and when it fails
desk('wr-15-deadline-preview-states.svg', 15, 'the deadline preview while the what-if forecast is computed, and when it fails',
  'Deadlines for Example plan (web 04\'s sheet) while P2\'s new date is being previewed: "→ Forecasting…" with a spinner while the what-if forecast is computed (PROPOSED words), and, in the inset, "→ No preview for this date. You can still save." when it fails (PROPOSED). "Save deadlines" stays on in both: the service recomputes the forecast on save anyway (D3).',
  (c) => {
    desktopChrome(c, 'Plans')
    dimmedPlan(c)
    const sx = sheet(c, 'Deadlines for Example plan', 600)
    const X = sx + 32
    const fw = 600 - 64
    const tier = (t: string, y: number, date: string, fc: string, focus = false): void => {
      c.text(t, X, y, { size: 15, weight: 700 })
      c.field(X + 40, y - 22, 200, date, { focus })
      c.text(fc, X + 260, y - 2, { size: 13, fill: C.muted })
    }
    tier('P0', 120, '20 Mar 2030', 'Built')
    tier('P1', 180, '15 Apr 2030', 'Forecast 8 Apr, likely by 15 Apr')
    tier('P2', 240, '31 May 2030', 'Forecast 20 May, likely by 3 Jun', true)
    const py = 290
    c.add(`<path d="M${X + 36} ${py - 5} a7 7 0 1 1 7 7" fill="none" stroke="${C.accent}" stroke-width="2.2" stroke-linecap="round"/>`)
    c.text('→ Forecasting…', X + 62, py, { size: 14, weight: 600, fill: C.ink })
    inset(c, X, py + 30, fw, 70, 'If the what-if forecast fails (PROPOSED)')
    c.text('→ No preview for this date. You can still save.', X + 40, py + 78, { size: 14, weight: 600, fill: C.muted })
    c.button('Save deadlines', X, DH - 90, { kind: 'primary', h: 38, size: 14 })
    c.button('Cancel', X + c.btnW('Save deadlines', 14) + 12, DH - 90, { h: 38, size: 14 })
  })

// 16 · US-37: the keys sheet
overlay('wr-16-review-keys-help.svg', desktopReviewSession(), 16, 'the review session\'s "?" help: a "Keys" list',
  'Web 15 with "?" pressed: a dialog "Keys" listing each key of web 15\'s key line with the same word, one per line (the words are the plan\'s; the title "Keys", the list form and "Esc or ? closes this." are PROPOSED). Esc or "?" closes it.',
  (c) => {
    c.scrim(DW, DH)
    const w = 420
    const keys: [string, string][] = [['j', 'next'], ['k', 'previous'], ['a', 'the primary action'], ['h', 'hold'], ['o', 'open on GitHub'], ['t', 'take'], ['s', 'snooze'], ['?', 'help']]
    const h = 96 + keys.length * 40 + 30
    const x = (DW - w) / 2
    const y = (DH - h) / 2
    c.card(x, y, w, h)
    c.text('Keys', x + 28, y + 44, { size: 20, weight: 650 })
    c.close(x + w - 32, y + 36)
    keys.forEach(([k, l], i) => key(c, k, l, x + 28, y + 96 + i * 40))
    c.text('Esc or ? closes this.', x + 28, y + h - 24, { size: 12, fill: C.muted })
  })

// 17 · US-38: the new timeline line forms
desk('wr-17-timeline-verdict-handoff-request.svg', 17, 'step drawer lines for a request, a verdict and a handoff',
  'The step drawer of 7.18 People room (agent-9, which Ben paused at 09:12, §6.0) with a request line in the drawer\'s own pattern, "Paused by Ben 09:12". Inset: the other new line forms, "Review verdict <pass | fail | changes> by <agent> (<developer>) at <sha> <time>" (the verdict object\'s results, §3.4) and "Handed off to <agent> (<developer>) <time>: <why>", with example values. Every 7.18 line before 09:12 (times, sha e4f5a6b) is a PROPOSED example; §6.0 gains it.',
  (c) => {
    desktopChrome(c, 'Plans')
    dimmedPlan(c)
    const sx = sheet(c, '7.18 People room', 620)
    c.chip('Claimed by agent-9 (Ana)', sx + 32, 70, 'grey')
    c.text('Timeline', sx + 32, 130, { size: 14, weight: 650 })
    c.text('Newest last.', sx + 32 + tw('Timeline', 14, 650) + 12, 130, { size: 12, fill: C.muted })
    const events: [string, Phase | 'claim' | 'push' | 'req'][] = [
      ['Claimed by agent-9 (Ana) 08:30', 'claim'],
      ['Writing code 08:30–09:00 (30 min)', 'writing'],
      ['Pushed e4f5a6b, 3 files, 09:00', 'push'],
      ['Writing code 09:00–09:12 (12 min)', 'writing'],
      ['Paused by Ben 09:12', 'req'],
    ]
    const lx = sx + 44
    let y = 166
    c.line(lx, y, lx, y + (events.length - 1) * 46, C.line, 'stroke-width="2"')
    for (const [t, k] of events) {
      if (k === 'claim') c.add(round(lx, y, 6, `fill="${C.surface}" stroke="${C.accent}" stroke-width="2"`))
      else if (k === 'push') c.add(round(lx, y, 6, `fill="${C.accent}"`))
      else if (k === 'req') c.rect(lx - 6, y - 6, 12, 12, { r: 6, fill: C.surface, stroke: C.ink, sw: 2 })
      else c.dot(lx, y, k, false, 6)
      c.text(t, lx + 26, y + 5, { size: 14, weight: k === 'req' ? 650 : 500 })
      y += 46
    }
    const iy = y + 10
    inset(c, sx + 32, iy, 556, 150, 'The other new line forms, with example values (PROPOSED)')
    c.text('Review verdict pass by agent-7 (Ben) at e4f5a6b 09:38', sx + 52, iy + 52, { size: 14, weight: 500 })
    c.text('Handed off to agent-7 (Ben) 10:05: usage limit until 14:00', sx + 52, iy + 86, { size: 14, weight: 500 })
    c.text('Resumed by Ana 10:20', sx + 52, iy + 120, { size: 14, weight: 500 })
  })

// 18 · US-39: a restack the agent could not resolve
desk('wr-18-restack-conflict.svg', 18, 'a restack conflict the agent could not resolve: the step row and the queued alert',
  'Example plan\'s graph opened to controls, after 7.9 Sandbox merged: 7.8\'s restack met a conflict its agent could not resolve, so the row reads "Waiting for a person: restack conflict in `packages/core/src/dispatch/claims.ts`" (PROPOSED, in the row\'s existing "Waiting for a person: …" form), and a queued `restack-conflict` alert opens for the maintainers (PROPOSED reason, subject, why line and actions "Open PR", "Reassign"). A conflict the agent resolves is checked like any change and shows "Restacked on feat/<plan> at <sha>" as today.',
  (c) => {
    desktopChrome(c, 'Plans')
    c.text('Example plan', PX, TOP + 44, { size: 24, weight: 650 })
    c.chip('Rooms: stand-in', PX + tw('Example plan', 24, 650) + 16, TOP + 26, 'grey')
    const rows: GRow[] = [
      { indent: 0, label: 'P1', count: '5 of 9', frac: 5 / 9, open: true, dots: ['waiting', 'waiting'] },
      { indent: 1, label: 'controls', count: '1 of 3', frac: 1 / 3, open: true, dots: ['waiting'] },
      { indent: 2, label: '7.8 Dispatcher', count: '0 of 1', frac: 0, dots: ['waiting'], state: 'Waiting for a person: restack conflict in `packages/core/src/dispatch/claims.ts`', stateTone: C.amber },
      { indent: 2, label: '7.9 Sandbox', count: '1 of 1', frac: 1, dots: [], state: 'Merged', stateTone: C.green },
      { indent: 2, label: '7.10 Pause and stop', count: '0 of 1', frac: 0, dots: [], state: 'Ready' },
    ]
    const gb = graph(c, PX, TOP + 76, PW, rows, 270)
    sectionHead(c, 'Waiting for you', PX, gb + 50, 'accent')
    const card: AlertCard = { subject: '7.8 can\'t restack on feat/example-plan: `packages/core/src/dispatch/claims.ts` conflicts.', why: 'Its agent could not merge the new base. A person resolves it, or another agent tries.', buttons: [['Open PR', 'primary'], ['Reassign', 'secondary']], ownerTake: true, meta: 'Example plan · P1 · just now', tone: 'amber' }
    alertCard(c, card, PX, gb + 66, 860)
  })

// 19 · US-40: a failed job
desk('wr-19-job-failed.svg', 19, 'a failed job: its row in "Jobs on this plan" and the queued alert',
  '"Jobs on this plan" (decided in D25 4, which ends a job "Nothing to do" or "Findings: PR #<n>") gains a third ending, "Failed: <reason>", with "Run again" for maintainers; and a queued `job-failed` alert "<job> on <plan> failed: <reason>." with "Its next trigger runs it again." (PROPOSED reason, subject and why line). The jobs, times, PR #61 and the reason are PROPOSED examples.',
  (c) => {
    desktopChrome(c, 'Plans')
    c.text('Example plan', PX, TOP + 44, { size: 24, weight: 650 })
    bars(c, PX, TOP + 80, [640, 560, 600, 420])
    const jx = PX + 700
    const jw = RIGHT - jx
    c.text('Jobs on this plan', jx, TOP + 92, { size: 15, weight: 650 })
    const jobs: [string, string, string, string][] = [
      ['Sweep', '07:00', 'Nothing to do', C.muted],
      ['Upstream check', '08:00', 'Findings: PR #61', C.accent],
      ['Triage', '09:30', 'Failed: GitHub did not answer', C.red],
    ]
    c.card(jx, TOP + 108, jw, jobs.length * 64)
    jobs.forEach(([j, t, end, col], i) => {
      const y = TOP + 108 + i * 64
      if (i) c.line(jx + 16, y, jx + jw - 16, y)
      c.text(`${j} · ${t}`, jx + 20, y + 26, { size: 14, weight: 650 })
      c.text(end, jx + 20, y + 48, { size: 13, weight: 600, fill: col })
      if (end.startsWith('Failed')) c.button('Run again', jx + jw - 20 - c.btnW('Run again'), y + 16)
    })
    const ay = TOP + 108 + jobs.length * 64 + 60
    sectionHead(c, 'Waiting for you', jx, ay, 'accent')
    alertCard(c, { subject: 'Triage on Example plan failed: GitHub did not answer.', why: 'Its next trigger runs it again.', buttons: [['Run again', 'primary']], ownerTake: true, meta: 'Example plan · 10 min', tone: 'amber' }, jx, ay + 16, jw)
  })

// 20 · US-43: which commit is signed off, and what changed
desk('wr-20-signed-off-at.svg', 20, 'the graph-changed banner with "Signed off at <sha>" and "View changes"',
  'A plan page\'s header banner (§6.2, the plan\'s words) with a second line "Signed off at 9f8e7d6 · View changes" (PROPOSED): the sha the dispatcher and the gate follow, and a link to GitHub\'s compare view from that commit to the feature branch\'s head, so a maintainer sees the difference before "Sign off plan". The sha is a PROPOSED example.',
  (c) => {
    desktopChrome(c, 'Plans')
    c.text('Example plan', PX, TOP + 44, { size: 24, weight: 650 })
    c.chip('Rooms: stand-in', PX + tw('Example plan', 24, 650) + 16, TOP + 26, 'grey')
    let bx = RIGHT - c.btnW('Set deadlines')
    c.button('Set deadlines', bx, TOP + 20)
    bx -= c.btnW('Pause plan') + 10
    c.button('Pause plan', bx, TOP + 20)
    const y = TOP + 70
    c.rect(PX, y, PW, 76, { r: 10, fill: C.amberSoft, stroke: C.amber })
    c.fit('The graph changed after sign-off. Steps follow the signed-off graph until a maintainer signs off again.', PX + 18, y + 29, PW - 200, { size: 14, weight: 600, fill: C.amber })
    c.text('Signed off at', PX + 18, y + 56, { size: 13, fill: C.amber })
    c.text('9f8e7d6', PX + 18 + tw('Signed off at ', 13), y + 56, { size: 13, fill: C.amber, family: MONO })
    const vx = PX + 18 + tw('Signed off at ', 13) + 70
    c.text('· View changes', vx, y + 56, { size: 13, weight: 600, fill: C.accent })
    c.button('Sign off plan', RIGHT - 12 - c.btnW('Sign off plan'), y + 22, { kind: 'primary' })
    ;[0, 1, 2].forEach((i) => c.card(PX + i * ((PW - 32) / 3 + 16), y + 92, (PW - 32) / 3, 118))
    c.card(PX, y + 226, 640, DH - y - 250)
    c.card(PX + 664, y + 226, PW - 664, DH - y - 250)
  })

// 23 · US-53: "Free" as a step-row state
desk('wr-23-step-row-free.svg', 23, 'the step-row state "Free"',
  'Example plan\'s graph opened to P2 after agent-9 was revoked: 7.18\'s row reads "Free" (the word the agent card, US-12 and US-53 already use) until an agent claims it; the dispatcher offers it as it offers "Ready". Grouping 7.18–7.20 under one area is PROPOSED (§6.0 gives no areas for P2); 7.19\'s "Blocked by 7.14" and 7.20\'s "Ready" follow Keyring 07.',
  (c) => {
    desktopChrome(c, 'Plans')
    c.text('Example plan', PX, TOP + 44, { size: 24, weight: 650 })
    c.chip('Rooms: stand-in', PX + tw('Example plan', 24, 650) + 16, TOP + 26, 'grey')
    graph(c, PX, TOP + 76, 900, [
      { indent: 0, label: 'P1', count: '5 of 9', frac: 5 / 9, dots: ['waiting', 'fixing'] },
      { indent: 0, label: 'P2', count: '0 of 7', frac: 0, open: true, dots: [] },
      { indent: 1, label: 'board', count: '0 of 3', frac: 0, open: true, dots: [] },
      { indent: 2, label: '7.18 People room', count: '0 of 1', frac: 0, dots: [], state: 'Free', stateTone: C.accent },
      { indent: 2, label: '7.19 Cloud take-in', count: '0 of 1', frac: 0, dots: [], state: 'Blocked by 7.14', stateTone: C.muted },
      { indent: 2, label: '7.20 Open interface', count: '0 of 1', frac: 0, dots: [], state: 'Ready' },
    ])
  })

// 26 · US-55: room-rollback with "Open the anchor"
desk('wr-26-room-rollback-anchor.svg', 26, 'room-rollback with "Open the anchor" as its secondary action',
  'An urgent room-rollback card (§6.5\'s subject and why line) with its primary "Open the room" and a new secondary "Open the anchor" (PROPOSED; a link, as checkpoint-mismatch\'s), then "Open". The room name and versions are PROPOSED examples.',
  (c) => {
    desktopChrome(c, 'Now')
    pageTitle(c, 'Now')
    sectionHead(c, 'Urgent', PX, TOP + 90, 'red')
    subHead(c, 'Yours', PX, TOP + 120)
    alertCard(c, { subject: "Example plan's agent room went back in time: it was at version 412, it is now at 398.", why: "Records may be missing or old. A maintainer checks the room's host.", buttons: [['Open the room', 'primary'], ['Open the anchor', 'secondary']], ownerTake: true, meta: 'Example plan · just now', tone: 'red' }, PX, TOP + 130, 860)
  })

// 27 · US-56: A0k with a way back
desk('wr-27-a0k-other-ways.svg', 27, 'Sign in with Tessero Keyring, with "Other ways to sign in" under the code',
  'A0k as x drew it (the code, "Scan with Tessero Keyring", the number, "Waiting for your phone…") with "Other ways to sign in" under it (the start page\'s words, §6.2), leading back to "Sign in with GitHub". No end time is shown: a code that runs out says "This code has expired." with "Try again" (A0kx). The number 47 is PROPOSED.',
  (c) => {
    const w = 460
    const x = (DW - w) / 2
    const y = 130
    c.card(x, y, w, 590)
    wordmark(c, x + w / 2, y + 46, 22, 'middle')
    c.text('Sign in with Tessero Keyring', x + w / 2, y + 84, { size: 18, weight: 650, anchor: 'middle' })
    qr(c, x + w / 2 - 110, y + 112, 220)
    c.text('Scan with Tessero Keyring', x + w / 2, y + 376, { size: 14, weight: 600, anchor: 'middle' })
    c.text('Type this number in Tessero Keyring: 47', x + w / 2, y + 412, { size: 14, anchor: 'middle' })
    const st = 'Waiting for your phone…'
    const sx = x + w / 2 - tw(st, 14, 600) / 2 - 18
    c.add(`<path d="M${sx} ${y + 452} a7 7 0 1 1 7 7" fill="none" stroke="${C.accent}" stroke-width="2.2" stroke-linecap="round"/>`)
    c.text(st, x + w / 2 + 6, y + 457, { size: 14, weight: 600, fill: C.muted, anchor: 'middle' })
    c.line(x + 60, y + 492, x + w - 60, y + 492)
    c.text('Other ways to sign in', x + w / 2, y + 520, { size: 13, weight: 600, fill: C.muted, anchor: 'middle' })
    c.button('Sign in with GitHub', x + 60, y + 536, { h: 40, size: 14, w: w - 120 })
  })

// 28 · US-25: a refusal on the ask card
desk('wr-28-ask-card-refused.svg', 28, 'a runner\'s refusal shown on the ask card',
  'People room (web 06\'s layout): agent-3\'s ask with its buttons, after "Accept assumption" was refused by the runner: the plan\'s kept message "Refused by <runner>: <reason>" sits on the card under its buttons, kept until dismissed; the hold and the buttons stay. Its place on the card is PROPOSED; the reason (a clock out by 45 s, §6.5 clock-skew\'s "Its requests may be refused") is a PROPOSED example.',
  (c) => {
    desktopChrome(c, 'People room')
    pageTitle(c, 'People room')
    c.text('Example plan · people', PX + tw('People room', 24, 650) + 16, TOP + 44, { size: 15, fill: C.muted })
    const mw = 860
    let y = TOP + 92
    c.avatar(PX + 16, y + 16, 'agent-3', 'agent')
    c.text("agent-3 · Ana's machine 1", PX + 44, y + 12, { size: 13, weight: 650, fill: C.agent })
    const hx = c.chip('agent', PX + 44 + tw("agent-3 · Ana's machine 1", 13, 650) + 10, y - 1, 'accent', 11) + 8
    c.text('09:15', hx, y + 12, { size: 12, fill: C.faint })
    y += 32
    const h = 236
    c.card(PX + 44, y, mw - 44, h, { left: C.agent })
    c.text('agent-3 asks Ana:', PX + 66, y + 30, { size: 14, weight: 650 })
    c.text('Waiting for Ana · 25 min', PX + mw - 20, y + 30, { size: 13, weight: 600, fill: C.amber, anchor: 'end' })
    c.text('Keep the old endpoint?', PX + 66, y + 56, { size: 14 })
    c.text('Recommendation: keep it for now and remove it in P2', PX + 66, y + 82, { size: 14, fill: C.muted })
    let bx = c.button('Accept assumption', PX + 66, y + 104, { kind: 'primary' }) + 8
    bx = c.button('Hold step', bx, y + 104) + 8
    c.button('Reassign', bx, y + 104)
    kept(c, "Refused by Ana's machine 1: its clock is 45 s off", PX + 66, y + 156, mw - 110)
    const cy = DH - 76
    c.rect(PX, cy, mw, 48, { r: 10, fill: C.surface, stroke: '#C9CED6' })
    c.text('Write a note…', PX + 16, cy + 30, { size: 14, fill: C.faint })
    c.button('Send', PX + mw - 16 - c.btnW('Send'), cy + 8, { kind: 'primary' })
  })

// 29 · US-26: a take-in refusal per branch
desk('wr-29-take-in-refused-branch.svg', 29, 'a take-in refusal shown on its branch row',
  'The review queue\'s "Take in" group (§6.2) after "Take in 2": one branch taken in (its PR opened) and one refused by the runner, its third line in red "Refused by Ana\'s machine 1: <reason>" in the place "Changed after you approved it" uses; the summary counts it as skipped, "Taken in: 1. Skipped: 1." The reason (a commit changing `.claude/settings.json`, a path agents may not change) and PR #64 are PROPOSED examples.',
  (c) => {
    desktopChrome(c, 'Review queue')
    pageTitle(c, 'Review queue')
    const tx = PX
    const tW = 720
    c.text('Take in', tx, TOP + 100, { size: 14, weight: 650 })
    const TR = 84
    const ty = TOP + 110
    c.card(tx, ty, tW, 2 * TR + 64)
    ;['7.10 Pause and stop', '7.11 Verifiers'].forEach((node, i) => {
      const ry = ty + 8 + i * TR
      if (i) c.line(tx + 16, ry, tx + tW - 16, ry)
      c.fit(`Example plan · ${node}`, tx + 20, ry + 29, tW - 140, { size: 14, weight: 650 })
      c.text(i === 0 ? 'PR #64 open' : 'View diff', tx + tW - 20, ry + 29, { size: 13, weight: 600, fill: C.accent, anchor: 'end' })
      c.fit('+120 −8 in 3 files · 2 commits · Checks passed', tx + 20, ry + 50, tW - 48, { size: 12 })
      if (i === 1) c.text("Refused by Ana's machine 1: a commit changes `.claude/settings.json`", tx + 20, ry + 70, { size: 12, weight: 600, fill: C.red })
      else c.text('Pushed 2 h ago', tx + 20, ry + 70, { size: 12, fill: C.muted })
    })
    c.text('Taken in: 1. Skipped: 1.', tx + 20, ty + 2 * TR + 44, { size: 14, weight: 650 })
  })

// 32 · US-42: the plan stays on the stand-in rooms
desk('wr-32-stand-in-kept.svg', 32, 'the queued alert when a host keeps its signal delay',
  'Now for a maintainer: a queued `stand-in-kept` alert (PROPOSED reason) "<plan> stays on the stand-in rooms: the host keeps its signal delay." with the why line "Live updates would wait for the host\'s delay." and "Open plan" (all PROPOSED), under "Waiting for you". Raised once per plan when the host refuses `signalDelay: none` (§3.3); the plan header keeps "Rooms: stand-in".',
  (c) => {
    desktopChrome(c, 'Now')
    pageTitle(c, 'Now')
    sectionHead(c, 'Waiting for you', PX, TOP + 90, 'accent', '· 1 · just now')
    alertCard(c, { subject: 'Example plan stays on the stand-in rooms: the host keeps its signal delay.', why: "Live updates would wait for the host's delay.", buttons: [['Open plan', 'primary']], ownerTake: true, meta: 'Example plan · P2 · just now', tone: 'amber' }, PX, TOP + 106, 860)
  })

// ================================================================ terminal panels

termPanel('tr-22-crctl-request-key.svg', 22, 'crctl refusals for a request key that is not a hardware key, or a signature without the touch',
  'Two new §6.4 lines (PROPOSED words) in the "Not allowed: … " and "Not … : …" forms crctl already uses: a key that is not an `sk-` key, and a signature made without the touch. The key fingerprint and the agent are PROPOSED examples.',
  [
    ['crctl runner start', 'cmd'],
    ['Not allowed: SHA256:q3Vx…7Lk (ssh-ed25519) is not a hardware key (sk-). Use a security key.', 'out'],
    ['', 'gap'],
    ['crctl pause agent-5', 'cmd'],
    ['Not signed: touch your security key when it blinks, then run the command again.', 'out'],
  ])
termPanel('tr-30-invite-code-expired.svg', 30, 'crctl agent invite-code when its code expires',
  'After 24 hours with no approval, `crctl agent invite-code` prints the Keyring side\'s first sentence, "This invitation has expired." (§3.16, E2x), and how to get a new code (PROPOSED), then exits; "Declined" stays for a refusal.',
  [
    ['crctl agent invite-code', 'cmd'],
    ['(the invitation code, shown until it is approved, declined or expires)', 'note'],
    ['', 'gap'],
    ['This invitation has expired. Run crctl agent invite-code for a new code.', 'out'],
  ])

// ================================================================ Keyring frames (mockup kit)
const KTOP = HEADER_BOTTOM + 24
const KBOTTOM = 800 - 34 - 64
const KRIGHT = CONTENT_X + CONTENT_W
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const ERROR = tok('color.error') as string
const ABOVE = "pushed above the tabs, like the plan's other Control room screens (§6.3)."
const fact = (s: Screen, label: string, value: string, y: number): number => s.text(value, s.label(label, y) + 2, { lineHeight: 24 }) + 10
/** A tinted message band (x/draw.ts's), optionally with a button. Returns the y below it. */
const band = (s: Screen, text: string, y: number, color = MUTED, o: { button?: string } = {}): number => {
  const lines = kwrap(text, CONTENT_W - 28, 16, true).length
  const h = Math.round(lines * 22 + 22) + (o.button ? 52 : 0)
  s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${color}" fill-opacity="0.10" stroke="${color}" stroke-width="1.5"/>`)
  const e = s.text(text, y + 11, { size: 16, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 22, color: color === MUTED ? undefined : color, bold: true })
  if (o.button) {
    const bw = textWidth(o.button, 16, true) + 28
    s.parts.push(`<rect x="${CONTENT_X + 14}" y="${e + 8}" width="${bw}" height="36" rx="8" fill="none" stroke="${color}" stroke-width="1.5"/>`,
      `<text x="${CONTENT_X + 14 + bw / 2}" y="${e + 31}" font-size="16" font-weight="600" fill="${color}" text-anchor="middle">${esc(o.button)}</text>`)
  }
  return y + h + 16
}
void SOFT
void KRIGHT

const KR: Mockup[] = [
  {
    file: 'kr-06-f0c-step-up-cancelled.svg',
    title: T(6, 'Confirm connect after the step-up was cancelled'),
    draw: (s) => {
      s.header('Control room')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Connect to control.example.org?', y)
        yy = sh.body("You'll see your team's agents and what each is doing.", yy + 6) + 16
        yy = band(sh, 'Cancelled. Nothing was sent.', yy)
        yy = sh.primaryButton('Connect', yy + 4) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: ABOVE },
    notes: ['After the app\'s step-up is cancelled on F0c, Keyring stays on the sheet and shows "Cancelled. Nothing was sent." (the one string of decision 10), kept until dismissed; nothing is stored. "Connect" asks again.', 'Its place in the sheet is PROPOSED; "control.example.org" is §6.0\'s origin.'],
  },
  {
    file: 'kr-07-f1e-never-reached.svg',
    title: T(7, 'Can\'t reach, with no status ever received'),
    draw: (s) => {
      s.header('Control room')
      band(s, "Can't reach the control room.", KTOP, ERROR, { button: 'Try again' })
    },
    omits: { tabBar: ABOVE, primary: '"Try again" sits in the banner (§6.3).' },
    notes: ['F1e when Keyring has never had a status: the banner drops "Last status <time>." and nothing is listed under it, not "No agents are running.", which would claim what Keyring does not know.', 'Banner as x drew F1e (kx-06); the missing time and the empty space are PROPOSED.'],
  },
  {
    file: 'kr-24-pausing-not-answered.svg',
    title: T(24, 'an agent\'s page when its runner has not answered the pause'),
    draw: (s) => {
      s.header('agent-5')
      let y = s.heading('7.8 Dispatcher', KTOP)
      y = s.text("Pausing: Ana's machine 1 hasn't answered", y + 6, { bold: true, color: MUTED }) + 14
      y = fact(s, 'Doing', 'Applying fixes', y)
      y = fact(s, 'Where', "Ana's machine 1", y)
      fact(s, 'Last push', '12 min ago', y)
    },
    omits: { tabBar: ABOVE, primary: 'no action while it pauses (as kx-12); Resume comes once it is Paused.' },
    notes: ['10 s after "Received" with no answer from the runner, the page\'s word "Pausing after its current change" becomes the board\'s "Pausing: <machine label> hasn\'t answered" (§6.2); it returns to "Pausing after its current change" once the runner answers.', '§6.0\'s Ana\'s machine 1 answers at once; it is used here only to show the state.'],
  },
]
export const WEB = out
export const KEYRING = KR
void A3; void A5; void A9; void M; void MH; void MW
