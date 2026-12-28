// The contact sheet for the board's web mockups (sheet.png beside this file): every NN-*.svg here (NN of two or three
// digits, in number order), desktop screens scaled into two columns, then the phone screens at full size in rows, then
// the terminal panels ("panel" in the name) at their own size, one to a row. Rendered with headless Chromium, so the
// sheet shows the SVGs as a browser draws them. No npm dependencies; temporary files go in the OS temp folder.
//
// Regenerate the SVGs, then this sheet:
//   node --experimental-strip-types docs/plans/agent-control-room-plan/web-mockups/web-mockups.ts
//   node --experimental-strip-types docs/plans/agent-control-room-plan/web-mockups/sheet.ts
// Chromium is taken from $CHROMIUM, else /usr/bin/chromium. Test: node --experimental-strip-types --test <dir>/sheet.test.ts
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const DESKTOP = { w: 1440, h: 900 }
export const PHONE = { w: 390, h: 844 }
/** A terminal panel's size when the file is not read (the layout tests); the sheet reads each panel's own. */
export const PANEL = { w: 980, h: 200 }

/** The mockups here, in number order: NN of two or three digits ("100-…" after "99-…"). */
export const screenFiles = (names: string[]): string[] =>
  names.filter((f) => /^\d{2,3}-[a-z0-9-]+\.svg$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b))

export interface SheetOpts { width: number; pad: number; gap: number; caption: number; columns: number }
export const DEFAULTS: SheetOpts = { width: 2400, pad: 32, gap: 32, caption: 34, columns: 2 }

export interface Box { file: string; x: number; y: number; w: number; h: number }

/**
 * Where each screen goes. Desktop screens (names containing "desktop") fill `columns` columns, scaled to fit; phone
 * screens follow at full size, as many to a row as fit, each row centred. Every box is followed by its caption.
 */
export const layout = (
  files: string[],
  o: SheetOpts = DEFAULTS,
  panelSize: (file: string) => { w: number; h: number } = () => PANEL,
): { boxes: Box[]; width: number; height: number } => {
  const inner = o.width - 2 * o.pad
  const desk = files.filter((f) => f.includes('desktop'))
  const phone = files.filter((f) => f.includes('phone'))
  const dw = (inner - (o.columns - 1) * o.gap) / o.columns
  const dh = (dw * DESKTOP.h) / DESKTOP.w
  const boxes: Box[] = []
  let y = o.pad
  desk.forEach((file, i) => {
    const col = i % o.columns
    const row = Math.floor(i / o.columns)
    boxes.push({ file, x: o.pad + col * (dw + o.gap), y: o.pad + row * (dh + o.caption + o.gap), w: dw, h: dh })
  })
  if (desk.length) y = o.pad + Math.ceil(desk.length / o.columns) * (dh + o.caption + o.gap)
  const perRow = Math.max(1, Math.floor((inner + o.gap) / (PHONE.w + o.gap)))
  for (let r = 0; r * perRow < phone.length; r++) {
    const row = phone.slice(r * perRow, (r + 1) * perRow)
    const rowW = row.length * PHONE.w + (row.length - 1) * o.gap
    const x0 = o.pad + (inner - rowW) / 2
    row.forEach((file, i) => boxes.push({ file, x: x0 + i * (PHONE.w + o.gap), y, w: PHONE.w, h: PHONE.h }))
    y += PHONE.h + o.caption + o.gap
  }
  for (const file of files.filter((f) => f.includes('panel'))) {
    const { w, h } = panelSize(file)
    const scale = Math.min(1, inner / w)
    boxes.push({ file, x: o.pad, y, w: w * scale, h: h * scale })
    y += h * scale + o.caption + o.gap
  }
  const height = Math.ceil(y - o.gap + o.pad)
  return { boxes, width: o.width, height }
}

const html = (dir: string, boxes: Box[], o: SheetOpts): string => {
  const figs = boxes.map((b) => {
    const svg = fs.readFileSync(path.join(dir, b.file), 'utf8').replace(/<svg ([^>]*?)width="\d+" height="\d+"/, (_m, attrs: string) => `<svg ${attrs}width="${b.w}" height="${b.h}"`)
    return `<div class="f" style="left:${b.x}px;top:${b.y}px;width:${b.w}px">${svg}<div class="c">${b.file}</div></div>`
  })
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}.f{position:absolute}` +
    `svg{display:block;outline:1px solid #d0d4da;border-radius:6px}.c{font:600 18px/${o.caption}px system-ui,sans-serif;color:#333}</style></head>` +
    `<body>${figs.join('')}</body></html>`
}

const pngSize = (file: string): [number, number] => { const b = fs.readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)] }

export const writeSheet = (dir: string, out = path.join(dir, 'sheet.png'), o: SheetOpts = DEFAULTS): string => {
  const chromium = process.env.CHROMIUM ?? '/usr/bin/chromium'
  if (!fs.existsSync(chromium)) throw new Error(`Chromium not found at ${chromium}; set CHROMIUM to its path`)
  const files = screenFiles(fs.readdirSync(dir))
  const size = (file: string): { w: number; h: number } => {
    const m = /<svg [^>]*?width="(\d+)" height="(\d+)"/.exec(fs.readFileSync(path.join(dir, file), 'utf8'))
    return m ? { w: Number(m[1]), h: Number(m[2]) } : PANEL
  }
  const { boxes, width, height } = layout(files, o, size)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'web-mockups-sheet-'))
  try {
    const page = path.join(tmp, 'sheet.html')
    fs.writeFileSync(page, html(dir, boxes, o))
    const shoot = (h: number): void => {
      execFileSync(chromium, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${path.join(tmp, 'profile')}`, `--window-size=${width},${h}`, `--screenshot=${out}`, `file://${page}`], { stdio: 'ignore' })
    }
    shoot(height)
    // some Chromium builds take the window chrome off the requested height; ask again for the difference
    const [, got] = pngSize(out)
    if (got !== height) shoot(2 * height - got)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
  const [w, h] = pngSize(out)
  return `${files.length} screens → ${out} ${w}x${h} ${Math.round(fs.statSync(out).size / 1024)} KB`
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(writeSheet(path.dirname(fileURLToPath(import.meta.url))))
}
