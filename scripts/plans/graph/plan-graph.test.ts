import assert from 'node:assert/strict'
import {dirname, resolve} from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

import {check, load, mermaid, ready, stackDeps, stories, testNodes, type Loaded, type Node} from './plan-graph.ts'

const node = (id: string, extra: Partial<Node> = {}): Node => ({
  id,
  step: id.split(':')[1],
  tier: 'P0',
  type: 'LOGIC',
  area: 'journeys',
  title: id,
  needs: [],
  ...extra,
})
const plan = (nodes: Node[], text: string, gate: 'pending' | 'passed' = 'passed'): Loaded => ({
  graph: {plan: 'a', doc: 'a.md', gate, nodes},
  path: '/x/a.graph.json',
  text,
})
const doc = `### 7.1 One (P0)
### 7.2 Two (P1)
### 7.3 Moved (moved to elsewhere) (P0)
| US-1 | M | As a | P0 | sees | A1 | 7.1, \`x.test.ts\` |
| US-2 | M | As a | P1 | sees | A2 | not claimed, because |
`
const good = () => [node('a:7.1'), node('a:7.2', {tier: 'P1', needs: ['a:7.1']})]

test('a matching graph passes and derives one test node per claimed story', () => {
  const l = [plan(good(), doc)]
  assert.deepEqual(check(l), [])
  assert.deepEqual(testNodes(l).map((t) => [t.id, t.mode, t.needs]), [['a:US-1', 'emulator', ['a:7.1']]])
})

test('cycles, unknown and later-tier dependencies, missing steps are errors', () => {
  const errors = (nodes: Node[]) => check([plan(nodes, doc)]).join('\n')
  assert.match(errors([node('a:7.1', {needs: ['a:7.2']}), node('a:7.2', {tier: 'P1', needs: ['a:7.1']})]), /cycle/)
  assert.match(errors([node('a:7.1', {needs: ['a:7.2']}), node('a:7.2', {tier: 'P1'})]), /later-tier/)
  assert.match(errors([node('a:7.1', {needs: ['b:7.9']}), good()[1]]), /unknown dependency/)
  assert.match(errors([good()[0]]), /step 7.2 has no node/)
})

test('ready waits for the planning gate and for start dependencies, and warns on shared files', () => {
  const nodes = [
    node('a:7.1', {touches: ['locales']}),
    node('a:7.2', {tier: 'P1', needs: ['a:7.1'], startNeeds: [], touches: ['locales']}),
  ]
  assert.equal(ready([plan(nodes, doc, 'pending')]).nodes.length, 0)
  const r = ready([plan(nodes, doc)])
  assert.deepEqual(r.nodes.map((n) => n.id), ['a:7.1', 'a:7.2'])
  assert.equal(r.overlaps.length, 1)
})

test('stack tables and stories are read from plan text', () => {
  assert.deepEqual(stackDeps('| 1 of 2 | 7.1 | P0 | x | none |\n| 2 of 2 | 7.2 | P0 | PR 1 | PR 1 |').get('7.2'), ['7.1'])
  assert.deepEqual(stories(doc)[0].steps, ['7.1'])
})

test('the graphs in docs/plans agree with their plans', () => {
  const loaded = load(resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/plans'))
  assert.ok(loaded.length >= 4)
  assert.deepEqual(check(loaded), [])
  assert.match(mermaid(loaded, 'access'), /^flowchart LR/)
})
