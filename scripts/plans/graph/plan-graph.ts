// Reads every docs/plans/**/*.graph.json and checks it against the plan it belongs to.
// Format and rules: docs/plans/CLAUDE.md, "Building in parallel".
//
//   node --experimental-strip-types scripts/plans/graph/plan-graph.ts check
//   node --experimental-strip-types scripts/plans/graph/plan-graph.ts ready [--ignore-gate]
//   node --experimental-strip-types scripts/plans/graph/plan-graph.ts mermaid <plan>
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'

export const TIERS = ['setup', 'P0', 'P1', 'P2', 'P3']
export const TYPES = ['SEC', 'DEVICE', 'FLOW', 'BACKEND', 'UI', 'LOGIC', 'DOCS']
export const AREAS = ['ask-approve', 'who-can-read', 'web-space', 'activity', 'start-recover', 'demo-page', 'contacts', 'journeys']
export const MODES = ['emulator', 'device', 'judgement']

export interface Node {
  id: string
  step: string
  contract?: boolean
  tier: string
  type: string
  area: string
  title: string
  needs: string[]
  startNeeds?: string[]
  touches?: string[]
  state?: 'in-progress' | 'done'
}

export interface Graph {
  plan: string
  doc: string
  gate: 'pending' | 'passed'
  checkStack?: boolean
  storyModes?: Record<string, string>
  nodes: Node[]
}

export interface Loaded {
  graph: Graph
  path: string
  text: string
}

export interface TestNode {
  id: string
  plan: string
  story: string
  tier: string
  mode: string
  needs: string[]
}

const cells = (line: string) =>
  line
    .split('|')
    .slice(1, -1)
    .map((c) => c.trim())

/** Step headings: `### 7.3 Title (P1)`. A step moved to another plan is a stub and has no node. */
export function stepHeadings(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of text.matchAll(/^### (7\.\d+[a-z]?) (.*)\((P\d)\)\s*$/gm)) {
    if (!/moved to/.test(m[2])) out.set(m[1], m[3])
  }
  return out
}

/** Story rows of a `| Story id | Persona | Story | Tier | Acceptance | Flow | Step / test |` table. */
export function stories(text: string): {id: string; tier: string; steps: string[]; claimed: boolean}[] {
  const out = []
  for (const line of text.split('\n')) {
    if (!/^\| US-\d+ \|/.test(line)) continue
    const c = cells(line)
    if (c.length !== 7 || c[3] === 'dropped') continue
    const head = c[6].split(';')[0].replace(/\([^)]*\)/g, '')
    out.push({
      id: c[0],
      tier: c[3],
      steps: [...head.matchAll(/(?<![\d.])7\.\d+[a-z]?/g)].map((m) => m[0]),
      claimed: !c[6].startsWith('not claimed'),
    })
  }
  return out
}

/** In-plan step dependencies from a subtask plan's stack table: `| PR n of N | Step | Tier | Base | Can start after |`. */
export function stackDeps(text: string): Map<string, string[]> {
  const rows = text
    .split('\n')
    .filter((l) => /^\| \d+ of \d+ \|/.test(l))
    .map(cells)
  const stepOfPr = new Map(rows.map((r) => [r[0].split(' ')[0], r[1]]))
  const out = new Map<string, string[]>()
  for (const r of rows) {
    const deps = [...r[4].matchAll(/PR (\d+)/g)].map((m) => stepOfPr.get(m[1]) ?? `PR ${m[1]}`)
    out.set(r[1], deps)
  }
  return out
}

export function load(plansDir: string): Loaded[] {
  return (readdirSync(plansDir, {recursive: true}) as string[])
    .filter((f) => f.endsWith('.graph.json'))
    .sort()
    .map((f) => {
      const path = join(plansDir, f)
      const graph = JSON.parse(readFileSync(path, 'utf8')) as Graph
      const doc = resolve(dirname(path), graph.doc)
      return {graph, path, text: existsSync(doc) ? readFileSync(doc, 'utf8') : ''}
    })
}

/** `needs` entries of the form `<plan>:tier:P1` mean every step node of that plan up to that tier. */
export function expand(all: Node[], refs: string[]): string[] {
  return refs.flatMap((ref) => {
    const m = /^(.+):tier:(P\d)$/.exec(ref)
    if (!m) return [ref]
    const limit = TIERS.indexOf(m[2])
    return all.filter((n) => n.id.startsWith(`${m[1]}:`) && !n.contract && TIERS.indexOf(n.tier) <= limit).map((n) => n.id)
  })
}

export const allNodes = (loaded: Loaded[]) => loaded.flatMap((l) => l.graph.nodes)

/** One test node per claimed story, depending on the step nodes that build it. */
export function testNodes(loaded: Loaded[]): TestNode[] {
  return loaded.flatMap(({graph, text}) =>
    stories(text)
      .filter((s) => s.claimed)
      .map((s) => ({
        id: `${graph.plan}:${s.id}`,
        plan: graph.plan,
        story: s.id,
        tier: s.tier,
        mode: graph.storyModes?.[s.id] ?? 'emulator',
        needs: graph.nodes.filter((n) => !n.contract && s.steps.includes(n.step)).map((n) => n.id),
      }))
  )
}

export function check(loaded: Loaded[]): string[] {
  const errors: string[] = []
  const all = allNodes(loaded)
  const byId = new Map<string, Node>()
  for (const n of all) {
    if (byId.has(n.id)) errors.push(`${n.id}: duplicate id`)
    byId.set(n.id, n)
  }
  for (const n of all) {
    if (!TIERS.includes(n.tier)) errors.push(`${n.id}: unknown tier ${n.tier}`)
    if (!TYPES.includes(n.type)) errors.push(`${n.id}: unknown work type ${n.type}`)
    if (!AREAS.includes(n.area)) errors.push(`${n.id}: unknown review area ${n.area}`)
    for (const dep of expand(all, [...n.needs, ...(n.startNeeds ?? [])])) {
      const d = byId.get(dep)
      if (!d) errors.push(`${n.id}: unknown dependency ${dep}`)
      else if (TIERS.indexOf(d.tier) > TIERS.indexOf(n.tier)) errors.push(`${n.id}: depends on later-tier ${dep}`)
    }
  }
  // cycles, over merge order and start order together
  const state = new Map<string, 1 | 2>()
  const visit = (id: string, trail: string[]) => {
    if (state.get(id) === 2) return
    if (state.get(id) === 1) {
      errors.push(`cycle: ${[...trail.slice(trail.indexOf(id)), id].join(' -> ')}`)
      return
    }
    state.set(id, 1)
    const n = byId.get(id)
    if (n) for (const d of expand(all, [...n.needs, ...(n.startNeeds ?? [])])) visit(d, [...trail, id])
    state.set(id, 2)
  }
  for (const n of all) visit(n.id, [])

  for (const {graph, path, text} of loaded) {
    const where = path.split('/').slice(-2).join('/')
    if (!text) {
      errors.push(`${where}: plan document ${graph.doc} not found`)
      continue
    }
    const headings = stepHeadings(text)
    const own = graph.nodes.filter((n) => !n.contract)
    for (const [step, tier] of headings) {
      const n = own.find((x) => x.step === step)
      if (!n) errors.push(`${where}: step ${step} has no node`)
      else if (n.tier !== tier) errors.push(`${n.id}: tier ${n.tier}, the plan says ${tier}`)
    }
    for (const n of graph.nodes) if (!headings.has(n.step)) errors.push(`${n.id}: the plan has no step ${n.step}`)
    if (graph.checkStack) {
      const stack = stackDeps(text)
      for (const n of own) {
        const inPlan = n.needs.filter((d) => d.startsWith(`${graph.plan}:`)).map((d) => d.slice(graph.plan.length + 1))
        const table = stack.get(n.step) ?? []
        if ([...inPlan].sort().join() !== [...table].sort().join())
          errors.push(`${n.id}: needs [${inPlan.join(', ')}], the stack table says [${table.join(', ')}]`)
      }
    }
    const list = stories(text)
    for (const t of testNodes([{graph, path, text}])) if (!t.needs.length) errors.push(`${t.id}: no step of this plan builds it`)
    for (const [id, mode] of Object.entries(graph.storyModes ?? {})) {
      if (!list.some((s) => s.id === id)) errors.push(`${where}: storyModes names unknown story ${id}`)
      if (!MODES.includes(mode)) errors.push(`${where}: unknown story mode ${mode}`)
    }
    if (graph.gate === 'passed' && /\bTBD\b/.test(text)) errors.push(`${where}: gate passed but the plan still says TBD`)
  }
  return errors
}

/** Nodes whose start dependencies are done, in plans that passed the planning gate. */
export function ready(loaded: Loaded[], ignoreGate = false): {nodes: Node[]; overlaps: string[]} {
  const all = allNodes(loaded)
  const done = new Set(all.filter((n) => n.state === 'done').map((n) => n.id))
  const nodes = loaded
    .filter((l) => ignoreGate || l.graph.gate === 'passed')
    .flatMap((l) => l.graph.nodes)
    .filter((n) => !n.state && expand(all, n.startNeeds ?? n.needs).every((d) => done.has(d)))
  const open = [...all.filter((n) => n.state === 'in-progress'), ...nodes]
  const overlaps: string[] = []
  open.forEach((a, i) => {
    for (const b of open.slice(i + 1)) {
      const shared = (a.touches ?? []).filter((t) => b.touches?.includes(t))
      if (shared.length) overlaps.push(`${a.id} and ${b.id} both touch ${shared.join(', ')}`)
    }
  })
  return {nodes, overlaps}
}

export function mermaid(loaded: Loaded[], plan: string): string {
  const g = loaded.find((l) => l.graph.plan === plan)?.graph
  if (!g) throw new Error(`no graph for plan ${plan}`)
  const key = (id: string) => id.replace(/[^A-Za-z0-9]/g, '_')
  const lines = ['flowchart LR']
  for (const n of g.nodes) lines.push(`    ${key(n.id)}["${n.step}${n.contract ? ' contract' : ''}: ${n.title} (${n.tier})"]`)
  for (const n of g.nodes)
    for (const d of expand(allNodes(loaded), n.startNeeds ?? n.needs)) lines.push(`    ${key(d)} --> ${key(n.id)}`)
  return lines.join('\n')
}

if (process.argv[1]?.endsWith('plan-graph.ts')) {
  const plans = resolve(dirname(process.argv[1]), '../../../docs/plans')
  const loaded = load(plans)
  const [cmd = 'check', ...rest] = process.argv.slice(2)
  if (cmd === 'mermaid') console.log(mermaid(loaded, rest[0]))
  else {
    const errors = check(loaded)
    if (errors.length) {
      console.error(errors.join('\n'))
      process.exit(1)
    }
    if (cmd === 'ready') {
      const r = ready(loaded, rest.includes('--ignore-gate'))
      for (const n of r.nodes) console.log(`${n.id}${n.contract ? ' (contract)' : ''}  ${n.tier} ${n.type} ${n.area}  ${n.title}`)
      for (const o of r.overlaps) console.log(`warning: ${o}`)
      if (!r.nodes.length) console.log('nothing ready (has the plan passed its planning gate?)')
    } else {
      console.log(`${loaded.length} graphs, ${allNodes(loaded).length} build nodes, ${testNodes(loaded).length} story test nodes: ok`)
    }
  }
}
