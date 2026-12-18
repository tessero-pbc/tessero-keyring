// node --experimental-strip-types --test docs/plans/agent-control-room-plan/web-mockups/sheet.test.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { DEFAULTS, layout, PHONE } from './sheet.ts'

const names = (d: number, p: number): string[] => [
  ...Array.from({ length: d }, (_, i) => `${String(i + 1).padStart(2, '0')}-desktop-x.svg`),
  ...Array.from({ length: p }, (_, i) => `${String(d + i + 1).padStart(2, '0')}-phone-x.svg`),
]

const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h + DEFAULTS.caption && b.y < a.y + a.h + DEFAULTS.caption

test('every screen gets a box inside the page, and no two boxes overlap', () => {
  for (const [d, p] of [[14, 6], [6, 4], [1, 0], [0, 7], [3, 11]]) {
    const { boxes, width, height } = layout(names(d, p))
    assert.equal(boxes.length, d + p)
    for (const b of boxes) {
      assert.ok(b.x >= DEFAULTS.pad - 0.001 && b.x + b.w <= width - DEFAULTS.pad + 0.001, `${b.file} x`)
      assert.ok(b.y >= DEFAULTS.pad && b.y + b.h + DEFAULTS.caption <= height, `${b.file} y`)
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlap(boxes[i], boxes[j]), `${boxes[i].file} / ${boxes[j].file}`)
  }
})

test('desktop screens fill two columns at 16:10; phones keep their size and wrap at five a row', () => {
  const { boxes } = layout(names(14, 6))
  const desk = boxes.filter((b) => b.file.includes('desktop'))
  assert.equal(new Set(desk.map((b) => b.x)).size, 2)
  for (const b of desk) assert.ok(Math.abs(b.w / b.h - 1440 / 900) < 1e-9)
  const phones = boxes.filter((b) => b.file.includes('phone'))
  for (const b of phones) assert.deepEqual([b.w, b.h], [PHONE.w, PHONE.h])
  assert.deepEqual([...new Set(phones.map((b) => b.y))].length, 2)
  assert.equal(phones.filter((b) => b.y === phones[0].y).length, 5)
  assert.ok(Math.min(...phones.map((b) => b.y)) > Math.max(...desk.map((b) => b.y + b.h)))
})

test('the height ends one padding below the last caption', () => {
  const { boxes, height } = layout(names(2, 1))
  const last = boxes.at(-1)!
  assert.equal(height, Math.ceil(last.y + last.h + DEFAULTS.caption + DEFAULTS.pad))
})
