// Tests for tokens.ts. Run: node --experimental-strip-types --test scripts/plans/mockup-kit/*.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { compileDenylist, DENYLIST, scanText } from '../../sync/brand-leak.mjs'
import { activeBrand, checkAnchor, fingerprint, loadPack, PACK, type Token, TOKENS, tok, tokensFor } from './tokens.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

/** Why each anchor of these tokens does not hold against the tree. */
const problemsOf = (tokens: Record<string, Token>): string[] => {
  const problems: string[] = []
  for (const [name, token] of Object.entries(tokens)) {
    for (const a of token.anchors) {
      const file = path.join(root, a.file)
      if (!fs.existsSync(file)) {
        problems.push(`${name}: ${a.file} is missing`)
        continue
      }
      const why = checkAnchor(token, a, fs.readFileSync(file, 'utf8'))
      if (why) problems.push(`${name}: ${why}`)
    }
  }
  return problems
}

test('every token still matches the theme source it was read from', () => {
  assert.equal(PACK.name, activeBrand(), 'the tokens are the pack brands/active.json names')
  assert.deepEqual(problemsOf(TOKENS), [], 'the theme changed: update the tokens, then regenerate the mockups (docs/plans/CLAUDE.md)')
})

test('every pack under brands/ draws with tokens that hold against this tree', async () => {
  const packs = fs.readdirSync(path.join(root, 'brands')).filter((d) => fs.existsSync(path.join(root, 'brands', d, 'theme.ts')))
  assert.ok(packs.length >= 2, `only ${packs.join(', ')} under brands/`)
  for (const name of packs) {
    assert.deepEqual(problemsOf(await tokensFor(await loadPack(name))), [], `brands/${name}: update its tokens (brands/${name}/mockup-tokens.mjs or tokens.ts)`)
  }
})

test("a pack's mockup-tokens.mjs replaces base tokens in place, may add its own, and is handed the pack's theme", async () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'mockup-tokens-'))
  try {
    const theme = (ink: string) =>
      `export const theme = { palette: { ink: '${ink}', cream: '#F0F0F0' }, derived: { tint: '#E0E0E0' }, status: {}, roles: { background: '#F0F0F0' }, fonts: { regular: 'A' } }\n`
    for (const [name, ink] of [['plain', '#101010'], ['own', '#202020']]) {
      fs.mkdirSync(path.join(fixture, 'brands', name), { recursive: true })
      fs.writeFileSync(path.join(fixture, 'brands', name, 'theme.ts'), theme(ink))
      fs.writeFileSync(path.join(fixture, 'brands', name, 'brand.json'), '{ "identity": { "appName": "X" } }\n')
    }
    fs.writeFileSync(path.join(fixture, 'brands', 'active.json'), '{ "brand": "own" }\n')
    fs.writeFileSync(
      path.join(fixture, 'brands', 'own', 'mockup-tokens.mjs'),
      "export default ({ t, pack, base }) => ({ 'color.primary': t(pack.colors.ink), 'extra.name': t(String(pack.values.identity.appName)), 'space.md': t(base['space.md'].value) })\n",
    )
    assert.equal(activeBrand(fixture), 'own')
    const plain = await tokensFor(await loadPack('plain', fixture), fixture)
    const own = await tokensFor(await loadPack('own', fixture), fixture)
    assert.equal(plain['header.gradient.0'].value, '#101010', 'a base colour shared code reads from the pack is the pack value')
    assert.equal(own['header.gradient.0'].value, '#202020')
    assert.equal(own['color.primary'].value, '#202020')
    assert.equal(own['extra.name'].value, 'X')
    const keys = Object.keys(own)
    assert.deepEqual(keys.slice(0, -1), Object.keys(plain), 'replaced tokens keep their place, added ones follow')
    assert.equal(keys.at(-1), 'extra.name')
    assert.notEqual(fingerprint(own), fingerprint(plain))
    fs.writeFileSync(path.join(fixture, 'brands', 'active.json'), '{ "brand": "../own" }\n')
    assert.throws(() => activeBrand(fixture), /must name a pack folder/)
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true })
  }
})

test('tok refuses a name the active pack has no token for', () => {
  assert.equal(tok('space.md'), TOKENS['space.md'].value)
  assert.throws(() => tok('no.such.token'), /no mockup token "no\.such\.token"/)
})

test('the shared mockup-kit token files carry no brand vocabulary (scripts/sync/brand-leak.mjs)', () => {
  const entries = compileDenylist(JSON.parse(fs.readFileSync(path.join(root, DENYLIST), 'utf8')))
  const files = ['scripts/plans/mockup-kit/tokens.ts', 'scripts/plans/mockup-kit/tokens.test.ts']
  const hits = files.flatMap((f) => scanText(f, fs.readFileSync(path.join(root, f), 'utf8'), entries))
  assert.deepEqual(hits.map((h) => `${h.path}:${h.line}: ${h.match}`), [])
})

test('checkAnchor: a changed value, a vanished alias and a missing block are each reported', () => {
  const src = "export const Buttons = {\n  primary: {\n    borderRadius: 10,\n    backgroundColor: ColorPalette.brand.primary,\n  },\n  other: {\n    borderRadius: 3,\n  },\n}\n"
  const radius: Token = { value: 10, anchors: [] }
  const at = (p: RegExp, pathParts = ['export const Buttons', '  primary: {']) => ({ file: 'x.ts', path: pathParts, pattern: p })
  assert.equal(checkAnchor(radius, at(/borderRadius: (\d+)/), src), null)
  assert.match(checkAnchor({ value: 12, anchors: [] }, at(/borderRadius: (\d+)/), src) ?? '', /has 10, the token has 12/)
  // The block ends at its closing brace, so `other`'s radius is not read as `primary`'s.
  assert.match(checkAnchor(radius, at(/borderRadius: 3/), src) ?? '', /no longer matches/)
  assert.equal(checkAnchor(radius, at(/backgroundColor: ColorPalette\.brand\.primary,/), src), null)
  assert.match(checkAnchor(radius, at(/x/, ['export const Inputs']), src) ?? '', /block "export const Inputs" not found/)
  // An absent anchor holds only while nothing matches: a new override is reported.
  assert.equal(checkAnchor(radius, { ...at(/fontSize:/), absent: true }, src), null)
  assert.match(checkAnchor(radius, { ...at(/borderRadius:/), absent: true }, src) ?? '', /now matches/)
  assert.match(checkAnchor(radius, { ...at(/x/, ['export const Inputs']), absent: true }, src) ?? '', /not found/)
  assert.equal(checkAnchor({ value: '#622c62', anchors: [] }, at(/'(#\w+)'/, []), "const A = '#622C62'"), null) // hex case-insensitive
})

test('fingerprint changes with any value and is stable otherwise', () => {
  const a = fingerprint()
  assert.equal(a, fingerprint())
  assert.match(a, /^[0-9a-f]{12}$/)
  const changed = { ...TOKENS, 'space.md': { ...TOKENS['space.md'], value: -1 } }
  assert.notEqual(fingerprint(changed), a)
})
