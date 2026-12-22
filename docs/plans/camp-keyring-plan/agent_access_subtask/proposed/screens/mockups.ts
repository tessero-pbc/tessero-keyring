// PROPOSED mockups for agent_access_subtask.md, story by story: every frame its stories need that no picture in
// ../../mockups shows yet. Every screen here is a proposal for agreement, not a decision. Copy marked as the plan's is
// verbatim from it; every other word is PROPOSED, and a dashed orange box tagged "proposed" marks a PROPOSED element.
// NN-<slug>.svg here: Tessero Keyring frames, drawn with scripts/plans/mockup-kit. ../web/NN-<slug>.svg: the demo
// assistant page and the community's member portal, plain web frames, 1440x900, SVG 1.1 presentation subset.
// Regenerate after any change here or to the tokens (from the repository root):
//   node --experimental-strip-types docs/plans/camp-keyring-plan/agent_access_subtask/proposed/screens/mockups.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/camp-keyring-plan/agent_access_subtask/proposed/screens
// Drawn with the Tessero brand pack (mockup kit tokens 3ff7e8dd78a1): scripts/plans/mockup-kit/kit.ts and
// brands/tessero/mockup-tokens.mjs as they are on docs/plans-agent-control-room. This branch does not have them yet,
// and its kit draws the framework's purple buttons, so these proposals stay outside mockups/ folders: take those two
// files from that branch to regenerate with the commands above, and do not commit them here.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ASSUMED, CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, TAB_TOP, textWidth, type Mockup, type Screen, writeMockups } from '../../../../../../scripts/plans/mockup-kit/kit.ts'
import { tok } from '../../../../../../scripts/plans/mockup-kit/tokens.ts'

const OUT = path.dirname(fileURLToPath(import.meta.url))
const WEB_OUT = path.join(OUT, '..', 'web')
const PX = 20, PY = 20, PW = 360, PH = 780
const TOP = HEADER_BOTTOM + 24
const BOTTOM = TAB_TOP - 64
const NOTAB_BOTTOM = PY + PH - 34 - 64
const RIGHT = CONTENT_X + CONTENT_W
const MUTED = tok('color.mediumGrey') as string
const SOFT = tok('color.lightGrey') as string
const INK = tok('button.primary.fill') as string
const BTN_H = 2 * (tok('button.primary.paddingVertical') as number) + (tok('button.text.lineHeight') as number)

// ---------------------------------------------------------------- the plan's words, used more than once
const TAB_NOTE = 'In the My Agent tab (MyAgentStack.tsx), as the existing HCP screens are (§6).'
const NOT_REACHED = 'Your VTA could not be reached. Nothing is shown until it answers.'
const APPROVE_NOTICE = 'Approving lets this tool read what is listed, for this purpose. What it does with what it reads is up to the tool.'
const NOT_IN_PLAN = 'Not in this plan: unscheduled (agent_access_subtask, Appendix).'
const SPIN = 'The spinner stands for the existing spinner (§6); the plan does not draw loading states.'

// ---------------------------------------------------------------- helpers (copied from the subtask's mockups.ts, then extended)
type S = Screen
const approveRows = (s: S, y: number, long = 'Once, within 10 minutes'): number => {
  y = s.layerRow('Who is asking', y, { muted: '<client>, run by <operator>' })
  y = s.layerRow('What for', y, { muted: '<purpose>' })
  y = s.layerRow('What it can read', y, { muted: '<categories>' })
  return s.layerRow('For how long', y, { muted: long })
}
const actionRows = (s: S, y: number, sentTo: string): number => {
  y = s.layerRow('Who is asking', y, { muted: '<client>, run by <operator>' })
  y = s.layerRow('What it will do', y, { muted: '<action>' })
  y = s.layerRow('Sent to', y, { muted: sentTo })
  y = s.layerRow('What it sends', y, { muted: '<items>' })
  return s.layerRow('When', y, { muted: 'Once, within 10 minutes' })
}
const settingsRows = (s: S, y = TOP): number => {
  y = s.label('Your VTA enforces these', y)
  y = s.layerRow('Never give my context to', y, { muted: 'None' })
  y = s.layerRow('Ask me before my VTA runs', y, { muted: 'None' })
  y = s.label('Connected tools are asked to follow these', y + 10)
  y = s.layerRow('Share', y, { muted: 'On its own' })
  y = s.layerRow('Sign', y, { muted: 'Needs my approval' })
  return s.layerRow('Transact', y, { muted: 'Never' })
}
const limitRows = (s: S, y = TOP): number => {
  y = s.layerRow('Ask me first', y, { muted: 'Share, sign and transact need my approval', outline: tok('color.primary') as string })
  y = s.layerRow('Read-only helpers', y + 8, { muted: 'Share needs my approval. Sign and transact: never' })
  return s.layerRow('Trusted helpers', y + 8, { muted: 'Share on their own. Sign and transact need my approval' })
}
/** A dashed orange box with a "proposed" tag: an annotation round a PROPOSED element, not part of the screen. */
const prop = (s: S, x: number, y: number, w: number, h: number): void => {
  const tw = textWidth('proposed', 10, true, 'system') + 10
  s.parts.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${ASSUMED}" stroke-width="1.5" stroke-dasharray="4 3"/>`,
    `<rect x="${x + w - tw - 6}" y="${y - 8}" width="${tw}" height="15" rx="7.5" fill="${ASSUMED}"/>`,
    `<text x="${x + w - 6 - tw / 2}" y="${y + 3}" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="#FFFFFF" text-anchor="middle">proposed</text>`,
  )
}
/** Wrap a drawing call in a proposed box: runs `f` from y and boxes what it drew. */
const propose = (s: S, y: number, f: (y: number) => number, x = CONTENT_X - 6, w = CONTENT_W + 12): number => {
  const end = f(y + 4)
  prop(s, x, y - 2, w, end - y + 6)
  return end + 6
}
const spinner = (s: S, cx: number, cy: number, r = 22): void => {
  s.parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${SOFT}" stroke-width="${r / 4.4}"/><path d="M${cx} ${cy - r} a${r} ${r} 0 0 1 ${r} ${r}" fill="none" stroke="${INK}" stroke-width="${r / 4.4}" stroke-linecap="round"/>`)
}
const loading = (s: S): void => spinner(s, CONTENT_X + CONTENT_W / 2, TOP + 120)
/** A greyed, untappable button (the kit has no disabled button). */
const disabled = (s: S, label: string, y: number, kind: 'primary' | 'secondary' = 'primary'): number => {
  const r = tok('button.primary.radius')
  s.parts.push(kind === 'primary'
    ? `<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${BTN_H}" rx="${r}" fill="${SOFT}"/>`
    : `<rect x="${CONTENT_X + 1}" y="${y + 1}" width="${CONTENT_W - 2}" height="${BTN_H}" rx="${r}" fill="none" stroke="${SOFT}" stroke-width="2"/>`)
  s.parts.push(`<text x="${CONTENT_X + CONTENT_W / 2}" y="${y + BTN_H / 2 + 6}" font-size="18" font-weight="700" fill="#FFFFFF" text-anchor="middle">${esc(label)}</text>`)
  if (kind === 'secondary') s.parts[s.parts.length - 1] = s.parts[s.parts.length - 1].replace('fill="#FFFFFF"', `fill="${SOFT}"`)
  return y + BTN_H + (kind === 'secondary' ? 2 : 0)
}
const chevron = (s: S, cy: number): void => { s.parts.push(`<path d="M${RIGHT - 8} ${cy - 6} l6 6 l-6 6" fill="none" stroke="${MUTED}" stroke-width="2" stroke-linecap="round"/>`) }
const rule = (s: S, y: number): void => { s.parts.push(`<line x1="${CONTENT_X}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="${SOFT}" stroke-width="1"/>`) }
/** A row that opens something: a layerRow with a chevron. */
const navRow = (s: S, title: string, y: number, muted?: string): number => {
  const end = s.layerRow(title, y, muted ? { muted } : {})
  chevron(s, (y + end) / 2)
  rule(s, end)
  return end
}
/** A row indented under its parent (a sub-agent's row, §3.3), drawn with a lead line. */
const indented = (s: S, title: string, muted: string, y: number): number => {
  const ind = 22
  s.parts.push(`<path d="M${CONTENT_X + 6} ${y + 4} v18 h10" fill="none" stroke="${SOFT}" stroke-width="2"/>`)
  let yy = s.text(title, y + 8, { bold: true, x: CONTENT_X + ind, width: CONTENT_W - ind, lineHeight: 24 })
  yy = s.text(muted, yy + 2, { color: MUTED, x: CONTENT_X + ind, width: CONTENT_W - ind, lineHeight: 24 })
  return Math.max(y + 44, yy + 8)
}
/** A row with a bold title and several muted lines (Activity rows with their time, or "Not checked"). */
const row = (s: S, title: string, lines: string[], y: number): number => {
  let yy = s.text(title, y + 8, { bold: true, lineHeight: 24 })
  for (const l of lines) yy = s.text(l, yy + 2, { color: MUTED, lineHeight: 24 })
  return Math.max(y + 44, yy + 8)
}
const notLoaded = (s: S, title = NOT_REACHED): void => {
  s.errorNotice(title, TOP)
  s.primaryButton('Try again', BOTTOM)
}
const detailsBehind = (s: S): void => {
  s.header(undefined, { placeholder: '<client>' })
  s.tabBar('myAgent')
}
const addedRows = (s: S, y: number): number => {
  y = s.layerRow('<note>', y, { muted: 'Added by <client>' })
  return s.layerRow('<note>', y, { muted: 'Added by <client>. Only you can see this.' })
}
const myDevices = (s: S): number => {
  s.header('My devices')
  s.tabBar('myAgent', { assumed: 'the plan does not say which tab holds My devices; drawn in My Agent.' })
  let y = s.label('<devices>', TOP)
  y = s.placeholder(y + 6, [CONTENT_W * 0.6, CONTENT_W * 0.45, CONTENT_W * 0.6, CONTENT_W * 0.45])
  rule(s, y + 10)
  return y + 24
}
const signIn = (s: S): void => {
  s.header(undefined, { placeholder: '<title>', assumed: 'the existing sign-in screen (SignIn.tsx) has a title the plan does not quote.' })
}
const SIGNIN_TABS = 'Opened from Scan over the tabs, as the existing community sign-in is (Flow F; existing SignIn.tsx).'
const SIGNIN_NOTE = 'Existing screen, unchanged by this plan; words from §6.1 Flow F.'
const vtaAsk = (s: S): void => { s.header('Which VTA?') }
const VTA_TABS = 'Opened from Scan over the tabs (existing VtaAsk.tsx, Flow A).'
const VTA_NOTE = 'Existing "Which VTA?" screen (VtaAsk.tsx), unchanged by this plan; words from §6.1 Flow A.'

// ---------------------------------------------------------------- the Keyring frames
type K = { n: number; frame: string; slug: string; what: string; words: 'the plan\'s words' | 'PROPOSED words' | 'the plan\'s words, PROPOSED placement'; draw: (s: S) => void; notes: string[]; omits?: Mockup['omits'] }
const K: K[] = [
  // ---- Flow A: the one-scan start (US-2)
  { n: 1, frame: 'A2', slug: 'which-vta', what: '"Which VTA?"', words: "the plan's words", draw: (s) => {
    vtaAsk(s)
    let y = s.heading('Let “<site>” send you a request?', TOP)
    y = s.body("It only gets your VTA's address. It can't see anything until you approve.", y + 10)
    const b = s.primaryButton('Continue', NOTAB_BOTTOM - 56)
    s.secondaryButton('No thanks', b + 12)
  }, omits: { tabBar: VTA_TABS }, notes: [VTA_NOTE, '"Continue" makes a fresh did:peer on the client\'s mediator and sends one message carrying the VTA\'s DID; nothing can reply (§3.2).'] },
  { n: 2, frame: 'A2w', slug: 'sending-address', what: '"Which VTA?", sending', words: "the plan's words", draw: (s) => {
    vtaAsk(s)
    s.body("Sending your VTA's address…", TOP)
    spinner(s, CONTENT_X + CONTENT_W / 2, TOP + 90)
  }, omits: { tabBar: VTA_TABS, primary: 'nothing to tap while the one message is sent (A2w).' }, notes: [VTA_NOTE, SPIN] },
  { n: 3, frame: 'A2s', slug: 'address-sent', what: '"Which VTA?", sent', words: "the plan's words", draw: (s) => {
    vtaAsk(s)
    s.body('Sent. Go back to the site for the next step.', TOP)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: VTA_TABS }, notes: [VTA_NOTE, 'The page then sends hcp/grants/request to the VTA, which holds it pending; how the request reaches the person next is a gap (see proposed 10).'] },
  { n: 4, frame: 'A2e', slug: 'address-not-sent', what: '"Which VTA?", failed', words: "the plan's words", draw: (s) => {
    vtaAsk(s)
    s.errorNotice("Your VTA's address could not be sent. Check your connection, then scan the code again.", TOP)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: VTA_TABS }, notes: [VTA_NOTE, 'Nothing was sent; "Done" returns to Scan (A1).', 'Drawn as an error notice: the plan gives the words, not the style.'] },
  { n: 5, frame: 'A2x', slug: 'code-expired', what: '"Which VTA?", expired', words: "the plan's words", draw: (s) => {
    vtaAsk(s)
    s.errorNotice('This code has expired. Get a new one from the site.', TOP)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: VTA_TABS }, notes: [VTA_NOTE, 'Nothing is sent.'] },
  // ---- Flow A/B: approve states not drawn upstream
  { n: 6, frame: 'A3k', slug: 'checking', what: 'Approve, "Check again" reading the VTA', words: "the plan's words", draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    const y = s.errorNotice("We couldn't confirm your answer.", TOP, 'Check "Who can read it" before trying again.')
    approveRows(s, y + 12)
    disabled(s, 'Checking…', BOTTOM)
    spinner(s, CONTENT_X + 26, BOTTOM + BTN_H / 2, 10)
  }, omits: { primary: '"Check again" reads "Checking…" and is disabled while Keyring reads the request\'s state from the VTA (A3k); drawn greyed.' }, notes: [TAB_NOTE, 'Screen 06 while it reads. Nothing is sent again before this read; the outcome opens screen 01, 03, 04 or 05, or 06 again (§3.2).'] },
  { n: 7, frame: 'B1n', slug: 'no-recipient', what: 'Approve an action, no recipient stated', words: "the plan's words", draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    const y = actionRows(s, TOP, 'Not stated by the tool')
    s.body('Approving lets this tool do this once.', y + 8)
    const b = s.primaryButton('Approve', BOTTOM - 56)
    s.secondaryButton('Decline', b + 12)
  }, notes: [TAB_NOTE, 'Screen 16 when the purpose carries no trailing "Sent to:" line (§3.2 fallback): the person decides on the purpose text alone.'] },
  { n: 8, frame: 'B1s', slug: 'action-approved', what: 'Approved, an action', words: "the plan's words", draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    const y = s.heading('Approved.', TOP)
    s.body('<client> can do this once, until <time>.', y + 8)
    s.primaryButton('Done', BOTTOM)
  }, notes: [TAB_NOTE, 'Screen 03 with the action variant\'s body (§6.2). Shown only once the VTA confirms the grant.'] },
  { n: 9, frame: 'A3', slug: 'answer-by', what: 'Approve, with when the request expires', words: 'PROPOSED words', draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    let y = approveRows(s, TOP, 'For <n> hours')
    y = propose(s, y + 4, (yy) => s.body('Answer by <time>', yy))
    s.body(APPROVE_NOTICE, y + 4)
    const b = s.primaryButton('Approve', BOTTOM - 56)
    s.secondaryButton('Decline', b + 12)
  }, notes: [TAB_NOTE, 'GAP (US-3): "For how long" is the grant\'s term; nothing tells the person when the request itself expires. PROPOSED: the line "Answer by <time>" from the consent request\'s expiry (VTI-APV-008).', 'Also screen 01 with a timed read ("For <n> hours"), which 01 does not show.'] },
  { n: 10, frame: 'M0', slug: 'my-agent-home', what: 'My Agent home with the new rows and a pending request', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('My Agent', { assumed: 'the plan names "the My Agent home" but not its title; the tab reads "AI agents" when agent connect is on.' })
    s.tabBar('myAgent')
    let y = propose(s, TOP, (yy) => navRow(s, 'A request is waiting for your answer.', yy, '<client>'))
    y = s.placeholder(y + 8, [CONTENT_W * 0.6, CONTENT_W * 0.45])
    y = navRow(s, 'Who can read it', y + 10)
    y = navRow(s, 'Safety settings', y)
    navRow(s, 'Activity', y)
  }, omits: { primary: 'a home of rows; each opens its screen (§6.3, §6.4, §6.6).' }, notes: [TAB_NOTE, 'GAP: the entry rows are named in §6.3, §6.4 and §6.6 but no picture shows them; order is PROPOSED.', 'GAP (US-1 to US-3): "Keyring lists it as a pending request" (A2s) has no screen. PROPOSED: a row with the alert\'s words (§6.9) that opens screen 01. Grey bars: the home\'s existing content.'] },
  // ---- Flow C: safety settings
  { n: 11, frame: 'C1', slug: 'settings-loading', what: 'Safety settings, loading', words: "the plan's words", draw: (s) => {
    s.header('Safety settings'); s.tabBar('myAgent'); loading(s)
  }, omits: { primary: 'nothing to save until the VTA lists the settings (C1).' }, notes: [TAB_NOTE, SPIN, 'Lists hcp/rules/list, hcp/directives/list and the VTA approval rules.'] },
  { n: 12, frame: 'C1e', slug: 'settings-not-loaded', what: 'Safety settings, not loaded', words: "the plan's words", draw: (s) => {
    s.header('Safety settings'); s.tabBar('myAgent'); notLoaded(s)
  }, notes: [TAB_NOTE, 'The plan\'s not-loaded notice (§6.4), "same notice as 08" (C1e). "Try again" lists again.'] },
  { n: 13, frame: 'C2w', slug: 'settings-saving', what: 'Safety settings, saving', words: "the plan's words", draw: (s) => {
    s.header('Safety settings'); s.tabBar('myAgent')
    const y = settingsRows(s)
    s.body('A tool that says it follows your rules is asked, not enforced. Your VTA cannot see what it does.', y + 8)
    disabled(s, 'Saving…', BOTTOM)
  }, omits: { primary: '"Save" reads "Saving…" while it saves (§6.4); drawn greyed, as it cannot be tapped again.' }, notes: [TAB_NOTE, 'Nothing is shown as saved until the VTA lists it back; then screen 07 (C3) or 08 (C2e).'] },
  { n: 14, frame: 'C2', slug: 'start-from-example', what: 'Safety settings with "Start from an example"', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('Safety settings'); s.tabBar('myAgent')
    let y = propose(s, TOP - 6, (yy) => navRow(s, 'Start from an example', yy - 4))
    y = settingsRows(s, y + 4)
    s.text('A tool that says it follows your rules is asked, not enforced. Your VTA cannot see what it does.', y + 4, { size: 15, lineHeight: 20 })
    s.primaryButton('Save', BOTTOM)
  }, notes: [TAB_NOTE, 'GAP (US-14): §6.4 puts a row "Start from an example" on this screen, opening screen 18; screen 07 does not show it. Its place at the top is PROPOSED.', 'The footnote is set smaller here to fit.'] },
  { n: 15, frame: 'C2p', slug: 'share-picker', what: 'Safety settings, the picker for "Share"', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('Safety settings'); s.tabBar('myAgent')
    s.bottomSheet((q, y) => {
      y = q.heading('Share', y)
      y = q.layerRow('On its own', y + 8)
      y = q.layerRow('Needs my approval', y + 4, { outline: tok('color.primary') as string })
      return q.layerRow('Never', y + 4)
    })
  }, omits: { primary: 'a picker: tapping a value chooses it; nothing is written until "Save" (§6.4).' }, notes: [TAB_NOTE, 'GAP (US-13): "Each row opens a picker for its value" (§6.4); no picker is drawn. PROPOSED: a sheet of the three values, the current one outlined. The same for Sign and Transact.'] },
  { n: 16, frame: 'C2o', slug: 'never-give-picker', what: 'Safety settings, the picker for "Never give my context to"', words: 'PROPOSED words', draw: (s) => {
    s.header('Safety settings'); s.tabBar('myAgent')
    s.bottomSheet((q, y) => {
      y = q.heading('Never give my context to', y)
      y = q.layerRow('None', y + 8, { outline: tok('color.primary') as string })
      y = q.layerRow('<operator>', y + 4)
      y = q.layerRow('<operator>', y + 4)
      return q.label('Operators of tools that have asked before', y + 10)
    })
  }, omits: { primary: 'a picker: tapping chooses; nothing is written until "Save" (§6.4).' }, notes: [TAB_NOTE, 'GAP (US-13): no data source for the operator list. PROPOSED: the operators of clients that have asked this VTA before; the muted line is PROPOSED.', 'Question: can a person name an operator no tool has shown yet?'] },
  { n: 17, frame: 'C0w', slug: 'limits-saving', what: 'Choose simple limits, saving', words: "the plan's words", draw: (s) => {
    s.header('Choose simple limits'); s.tabBar('myAgent')
    const y = limitRows(s)
    s.body('Tools are asked to follow these, not forced. You can change each one in Safety settings.', y + 12)
    const b = disabled(s, 'Saving…', BOTTOM - 56)
    disabled(s, 'Not now', b + 12, 'secondary')
  }, omits: { primary: '"Use these" reads "Saving…" while it writes the three directives (§6.4); drawn greyed.' }, notes: [TAB_NOTE, 'Screen 18 after "Use these" (C2w). "Not now" is shown disabled too: PROPOSED, the plan does not say.'] },
  { n: 18, frame: 'C0e', slug: 'limits-not-saved', what: 'Choose simple limits, not saved', words: "the plan's words", draw: (s) => {
    s.header('Choose simple limits'); s.tabBar('myAgent')
    let y = s.errorNotice('Your VTA did not save this. Nothing changed.', TOP - 8)
    y = limitRows(s, y + 6)
    const b = s.primaryButton('Use these', BOTTOM - 56)
    s.secondaryButton('Not now', b + 12)
  }, notes: [TAB_NOTE, '"Errors as for Save" (§6.4): the error on screen 18 itself. The footnote of 18 is left out here to fit; it stays on the screen.', 'In the guided start the plan goes on to H2 after this error (H1b).'] },
  // ---- Flow D: who can read it and revoke
  { n: 19, frame: 'D0', slug: 'who-loading', what: 'Who can read it, loading', words: "the plan's words", draw: (s) => {
    s.header('Who can read it'); s.tabBar('myAgent'); loading(s)
  }, omits: { primary: 'no main action (§6.3).' }, notes: [TAB_NOTE, SPIN, 'useGrants() merges every registered adapter\'s list (§3.3).'] },
  { n: 20, frame: 'D0e', slug: 'who-not-loaded', what: 'Who can read it, not loaded', words: "the plan's words", draw: (s) => {
    s.header('Who can read it'); s.tabBar('myAgent'); notLoaded(s)
  }, notes: [TAB_NOTE, 'The not-loaded notice of §6.3. "Try again" lists again.'] },
  { n: 21, frame: 'D0l', slug: 'two-tools', what: 'Who can read it, two tools and a sub-agent indented', words: "the plan's words", draw: (s) => {
    s.header('Who can read it'); s.tabBar('myAgent')
    let y = s.label('Your context', TOP)
    y = s.layerRow('<client>', y, { muted: 'Reads <categories> until <time>' })
    y = indented(s, '<sub-agent>, through <client>', 'Reads <categories> until <time>', y)
    rule(s, y + 4)
    y = propose(s, y + 10, (yy) => s.layerRow('<second client>', yy, { muted: 'Reads <categories> until <time>' }))
  }, omits: { primary: 'no main action; a row opens its details (§6.3).' }, notes: [TAB_NOTE, 'US-21: a second instance of the demo page over the same categories is its own row. "<second client>" is a PROPOSED marker for its name.', 'US-7: the sub-agent row indented under its tool (§3.3); screen 19 draws it flush.'] },
  { n: 22, frame: 'D0d', slug: 'grant-details', what: 'A grant\'s details with "Activity" and "Revoke"', words: "the plan's words, PROPOSED placement", draw: (s) => {
    detailsBehind(s)
    let y = s.placeholder(TOP, [CONTENT_W * 0.7, CONTENT_W * 0.5, CONTENT_W * 0.6])
    rule(s, y + 10)
    y = propose(s, y + 18, (yy) => navRow(s, 'Activity', yy))
    s.primaryButton('Revoke', BOTTOM)
  }, notes: [TAB_NOTE, 'The existing HcpAgentDetailsScreen; grey bars stand for its existing rows. GAP: §6.6 adds "Activity" to it; no picture shows it. Place PROPOSED.'] },
  { n: 23, frame: 'D1', slug: 'revoke-sheet', what: 'The revoke sheet', words: "the plan's words", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => {
      y = q.heading('Revoke "<client>"?', y)
      y = q.body("It can't read anything new from now on. We'll tell it to stop using what it already read, and show you when it has heard.", y + 8)
      return q.primaryButton('Revoke', y + 16)
    })
  }, notes: [TAB_NOTE, 'Existing HcpRevokeSheet.tsx, unchanged (D1). Dismissing it sends nothing (D1c).', 'GAP: "can\'t read anything new" is shown before the sweep, which may end "Revoke incomplete" (D4).'] },
  { n: 24, frame: 'D2w', slug: 'revoking', what: 'The revoke sheet, revoking', words: "the plan's words", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => {
      y = q.body('Revoking "<client>"…', y)
      spinner(q, CONTENT_X + CONTENT_W / 2, y + 40)
      return y + 80
    })
  }, omits: { primary: 'nothing to tap while the VTA re-lists; "Revoked." is never shown before the full listing confirms (§6.5).' }, notes: [TAB_NOTE, 'The new in-progress line (§6.5), replacing "Revoked. Telling "<client>"…". The row reads "Revoking…" (screen 28).'] },
  { n: 25, frame: 'D2e', slug: 'vta-not-reached', what: 'The revoke sheet, VTA not reached', words: "the plan's words, PROPOSED placement", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => {
      y = q.body('We couldn\'t reach your VTA, so "<client>" is still connected.', y)
      return propose(q, y + 12, (yy) => { const b = q.primaryButton('Try again', yy + 4); return q.secondaryButton('Close', b + 12) })
    })
  }, notes: [TAB_NOTE, 'Existing copy (D2e). The revoking record is kept and retried at app start and on opening the list.', 'GAP (US-11): the acceptance retries "on Try again", but D2e names no action. PROPOSED: "Try again" and "Close", as on D4.'] },
  { n: 26, frame: 'D2r', slug: 'refused', what: 'The revoke sheet, refused', words: "the plan's words", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => q.body('Your VTA refused to revoke "<client>", so nothing changed here.', y) + 30)
  }, omits: { primary: 'the existing sheet closes; the plan quotes no button (D2r).' }, notes: [TAB_NOTE, 'Existing copy (D2r); nothing changes.'] },
  { n: 27, frame: 'D3n', slug: 'not-told', what: 'Revoked, the tool was not told', words: "the plan's words", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => {
      y = q.body('Revoked. Its next request will be refused.', y)
      y = q.body('Work it already started is not guaranteed to stop.', y + 8)
      y = q.body('We couldn\'t tell "<client>". Anything it read stops being usable at <time>.', y + 8)
      return q.primaryButton('Done', y + 16)
    })
  }, notes: [TAB_NOTE, 'Screen 09 when revocation.notified reads abandoned (§6.5): the not-told line in place of the told line.'] },
  { n: 28, frame: 'D3t', slug: 'telling', what: 'Revoked, telling the tool not yet known', words: 'PROPOSED words', draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => {
      y = q.body('Revoked. Its next request will be refused.', y)
      y = q.body('Work it already started is not guaranteed to stop.', y + 8)
      y = propose(q, y + 8, (yy) => q.body('Telling "<client>"…', yy))
      return q.primaryButton('Done', y + 12)
    })
  }, notes: [TAB_NOTE, 'GAP (US-9): the listing can confirm before revocation.notified is in the audit log; §6.5 has only "told" and "not told". PROPOSED: the old in-progress words without "Revoked.", replaced by the told or not-told line when it is read.'] },
  { n: 29, frame: 'D3a', slug: 'already-ended', what: 'The revoke sheet, already ended', words: "the plan's words", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => q.body('Access for "<client>" had already ended, so there was nothing to tell.', y) + 30)
  }, omits: { primary: 'the existing sheet closes; the plan quotes no button (D3a).' }, notes: [TAB_NOTE, 'Existing copy (D3a): nothing to revoke.'] },
  { n: 30, frame: 'D4', slug: 'incomplete-names', what: 'Revoke incomplete, with names', words: "the plan's words, PROPOSED placement", draw: (s) => {
    detailsBehind(s)
    s.bottomSheet((q, y) => {
      y = q.heading('Revoke incomplete', y)
      y = q.body('These still have access:', y + 8)
      y = propose(q, y + 10, (yy) => q.layerRow('<sub-agent>, through <client>', yy, { muted: 'Reads <categories> until <time>' }))
      y = q.body('Work it already started is not guaranteed to stop.', y + 8)
      const b = q.primaryButton('Try again', y + 14)
      return q.secondaryButton('Close', b + 12)
    })
  }, notes: [TAB_NOTE, 'Screen 10 with a remaining entry by name, as US-10\'s acceptance needs ("with its name"); 10 draws grey bars. The row\'s form is PROPOSED: the sub-agent row of §6.3.'] },
  { n: 31, frame: 'D0r', slug: 'incomplete-row-revoke', what: 'Who can read it, "Revoke" on an incomplete row', words: "the plan's words", draw: (s) => {
    s.header('Who can read it'); s.tabBar('myAgent')
    let y = s.label('Your context', TOP)
    y = s.layerRow('<client>', y, { muted: 'Reads <categories> until <time>' })
    y = s.tertiaryButton('Revoke', y)
    rule(s, y + 4)
    y = s.layerRow('<client>', y + 8, { muted: 'Revoke incomplete' })
    y = s.tertiaryButton('Revoke', y)
    rule(s, y + 4)
    s.layerRow('<client>', y + 8, { muted: 'Revoking…' })
  }, omits: { primary: 'no main action; each active row carries its own "Revoke" (§6.3).' }, notes: [TAB_NOTE, 'Screen 28 with the third row state: on a "Revoke incomplete" row, "Revoke" re-runs the sweep (§6.3, 7.24); 28 does not show it. A "Revoking…" row has none.'] },
  // ---- Flow E: activity
  { n: 32, frame: 'E1', slug: 'activity-loading', what: 'Activity, loading', words: "the plan's words", draw: (s) => {
    s.header('Activity'); s.tabBar('myAgent'); loading(s)
  }, omits: { primary: 'a read-only timeline (§6.6).' }, notes: [TAB_NOTE, SPIN, 'Reads hcp/audit/read and the VTA audit log, and calls audit/verify on the latest signed checkpoint.'] },
  { n: 33, frame: 'E1e', slug: 'activity-not-loaded', what: 'Activity, not loaded', words: "the plan's words", draw: (s) => {
    s.header('Activity'); s.tabBar('myAgent'); notLoaded(s, 'Activity could not be loaded.')
  }, notes: [TAB_NOTE, 'Its own not-loaded words (§6.6), not the VTA notice. "Try again" reads again.'] },
  { n: 34, frame: 'E2u', slug: 'not-checked', what: 'Activity, the log check not served', words: "the plan's words", draw: (s) => {
    s.header('Activity'); s.tabBar('myAgent')
    let y = row(s, '<client> read <category>', ['For: <purpose>', 'Not checked'], TOP)
    y = row(s, '<sub-agent>, through <client>, read <category>', ['For: <purpose>', 'Not checked'], y)
    y = row(s, 'You approved <client>', ['Not checked'], y)
    row(s, '<client> was told access ended', ['Not checked'], y)
  }, omits: { primary: 'a read-only timeline (§6.6).' }, notes: [TAB_NOTE, 'Screen 11 without the check line, each row reading "Not checked" (the fallback while an open upstream question stands). Each row also shows its time.'] },
  { n: 35, frame: 'E2r', slug: 'approved-then-revoked', what: 'Activity, an action approved then revoked, no read', words: 'PROPOSED words', draw: (s) => {
    s.header('Activity'); s.tabBar('myAgent')
    let y = s.label('Log checked: unchanged', TOP)
    y = row(s, 'You approved <client>', ['<time>'], y + 8)
    y = propose(s, y, (yy) => row(s, 'You revoked <client>', ['<time>'], yy))
    row(s, '<client> was told access ended', ['<time>'], y)
  }, omits: { primary: 'a read-only timeline (§6.6).' }, notes: [TAB_NOTE, 'US-38: the approval and the revoke, with no read. GAP: §6.6 has no row for the revoke itself (grant.revoked), only "was told access ended", which is absent when the tool was not told. PROPOSED: "You revoked <client>".'] },
  { n: 36, frame: 'E2f', slug: 'one-tool', what: 'Activity opened from a grant\'s details', words: 'PROPOSED words', draw: (s) => {
    s.header('Activity'); s.tabBar('myAgent')
    let y = propose(s, TOP, (yy) => s.label('<client>', yy))
    y = s.label('Log checked: unchanged', y + 4)
    y = s.layerRow('<client> read <category>', y + 8, { muted: 'For: <purpose>' })
    y = s.layerRow('<sub-agent>, through <client>, read <category>', y, { muted: 'For: <purpose>' })
    s.layerRow('You approved <client>', y)
  }, omits: { primary: 'a read-only timeline (§6.6).' }, notes: [TAB_NOTE, 'GAP (US-17): from a grant\'s details Activity is "that tool and grant" (Flow E), but nothing on screen says it is filtered. PROPOSED: the tool\'s name above the rows.'] },
  // ---- Flow F: community sign-in (existing screens)
  { n: 37, frame: 'F2', slug: 'sign-in-confirm', what: 'Sign-in, confirm', words: "the plan's words", draw: (s) => {
    signIn(s)
    s.heading('Sign in to <community>?', TOP)
    const b = s.primaryButton('Continue', NOTAB_BOTTOM - 56)
    s.secondaryButton('Cancel', b + 12)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'Claims the code at the community; the endpoints come from its verified DID document.'] },
  { n: 38, frame: 'F3', slug: 'sign-in-number', what: 'Sign-in, number', words: "the plan's words", draw: (s) => {
    signIn(s)
    let y = s.heading('Type the number shown on the website', TOP)
    y = s.body("It's two digits. You have one try.", y + 8)
    for (const i of [0, 1]) s.parts.push(`<rect x="${CONTENT_X + CONTENT_W / 2 - 66 + i * 72}" y="${y + 24}" width="60" height="72" rx="10" fill="#FFFFFF" stroke="${MUTED}" stroke-width="1.5"/>`)
  }, omits: { tabBar: SIGNIN_TABS, primary: 'the number is sent when typed; "Checking…" while it checks (F3).' }, notes: [SIGNIN_NOTE, 'The two boxes stand for the existing number field.'] },
  { n: 39, frame: 'F3e', slug: 'wrong-number', what: 'Sign-in, wrong number', words: "the plan's words", draw: (s) => {
    signIn(s)
    const y = s.heading('Not signed in', TOP)
    s.body("That isn't the number on the sign-in page. Refresh the page and scan the new code.", y + 8)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'Nothing is signed in.'] },
  { n: 40, frame: 'F4', slug: 'sign-in-review', what: 'Sign-in, review', words: "the plan's words", draw: (s) => {
    signIn(s)
    s.heading('Sign in this browser?', TOP)
    const b = s.primaryButton('Approve', NOTAB_BOTTOM - 56)
    s.secondaryButton('Decline', b + 12)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'The VTA signs identify and grant as the persona; "Approving…" while it does. The claim goes to the community, never to the page.'] },
  { n: 41, frame: 'F5', slug: 'signed-in', what: 'Sign-in, done', words: "the plan's words", draw: (s) => {
    signIn(s)
    const y = s.heading('Signed in', TOP)
    s.body('Signed in. You can return to the website.', y + 8)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'The page then reads the member from the VTC (proposed web 07).'] },
  { n: 42, frame: 'F2x', slug: 'sign-in-expired', what: 'Sign-in, expired', words: "the plan's words", draw: (s) => {
    signIn(s)
    const y = s.heading('Not signed in', TOP)
    s.body('This code has expired. Get a new one.', y + 8)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'Nothing is signed in.'] },
  { n: 43, frame: 'F2m', slug: 'not-a-member', what: 'Sign-in, not a member', words: "the plan's words", draw: (s) => {
    signIn(s)
    s.errorNotice("This sign-in code is from a community you haven't joined on this phone.", TOP)
  }, omits: { tabBar: SIGNIN_TABS, primary: 'the plan quotes no button; the screen "closes" (F2m).' }, notes: [SIGNIN_NOTE, 'Nothing is signed in. Drawn as an error notice: the plan gives the words, not the style.'] },
  { n: 44, frame: 'F2u', slug: 'community-unreachable', what: 'Sign-in, community unreachable', words: "the plan's words", draw: (s) => {
    signIn(s)
    const y = s.heading('Not signed in', TOP)
    s.body("This service can't be reached from your wallet.", y + 8)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'Nothing is signed in. Also the case when the lab VTC profile is not started.'] },
  { n: 45, frame: 'F4d', slug: 'sign-in-declined', what: 'Sign-in, declined', words: "the plan's words", draw: (s) => {
    signIn(s)
    const y = s.heading('Not signed in', TOP)
    s.body('Declined. Nothing was signed in.', y + 8)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'After "Decline" on F4.'] },
  { n: 46, frame: 'F4t', slug: 'sign-in-timed-out', what: 'Sign-in, timed out', words: "the plan's words", draw: (s) => {
    signIn(s)
    const y = s.heading('Not signed in', TOP)
    s.body('Time ran out, so nothing was signed in. Refresh the sign-in page and scan again.', y + 8)
    s.primaryButton('Done', NOTAB_BOTTOM)
  }, omits: { tabBar: SIGNIN_TABS }, notes: [SIGNIN_NOTE, 'Nothing is signed in.'] },
  // ---- Flow G: lost phone (existing card, one new line)
  { n: 47, frame: 'G1', slug: 'lost-a-phone', what: '"Lost a phone?"', words: "the plan's words", draw: (s) => {
    let y = myDevices(s)
    y = s.heading('Lost a phone?', y)
    y = s.text("1. Remove it above. It can't use your agent from then on.", y + 8, { size: 16, lineHeight: 21 })
    s.text("2. Change the keys of the identities this phone used, so any copy the lost phone kept stops working. Your contacts and communities keep working.", y + 8, { size: 16, lineHeight: 21 })
    s.primaryButton("Change my identities' keys", BOTTOM)
  }, notes: ['Existing card on My devices (LostPhoneCard.tsx), unchanged (G1). Grey bars: the device list above it.', 'The steps are set at 16 here to fit.'] },
  { n: 48, frame: 'G1w', slug: 'changing-keys', what: '"Lost a phone?", rotating', words: "the plan's words", draw: (s) => {
    let y = myDevices(s)
    y = s.heading('Lost a phone?', y)
    y = s.body("Changing your identities' keys…", y + 8)
    spinner(s, CONTENT_X + CONTENT_W / 2, y + 60)
  }, omits: { primary: 'nothing to tap while the VTA rotates the keys (G1w).' }, notes: ['Existing state (G1w). ' + SPIN] },
  { n: 49, frame: 'G1e', slug: 'agent-not-reached', what: '"Lost a phone?", VTA not reached', words: "the plan's words", draw: (s) => {
    let y = myDevices(s)
    y = s.heading('Lost a phone?', y)
    s.errorNotice("This step needs your identity's keys from your agent, and it can't be reached right now. Nothing is lost: carry on once it's back.", y + 8)
    s.primaryButton('Try again', BOTTOM)
  }, notes: ['Existing state (G1e). "Try again" tries the rotation again.'] },
  { n: 50, frame: 'G1o', slug: 'agent-too-old', what: '"Lost a phone?", agent too old', words: "the plan's words", draw: (s) => {
    let y = myDevices(s)
    y = s.heading('Lost a phone?', y)
    s.errorNotice('Your agent needs an update before Tessero Keyring can change its keys. Ask whoever runs your agent.', y + 8)
  }, omits: { primary: 'the plan quotes no button; the person "closes" (G1o). Nothing rotated.' }, notes: ['Existing state (G1o).'] },
  { n: 51, frame: 'G2', slug: 'keys-changed', what: '"Lost a phone?", done', words: "the plan's words, PROPOSED placement", draw: (s) => {
    let y = myDevices(s)
    y = s.heading('Lost a phone?', y)
    s.body('Done. Any copy on the lost phone no longer works.', y + 8)
    propose(s, BOTTOM - 6, (yy) => s.primaryButton('Who can read it', yy + 2))
  }, notes: ['Existing done line (G2). GAP (US-25): the acceptance "then opens Who can read it" has no control. PROPOSED: a button with the screen\'s name, opening the screen of §6.3 to revoke what the lost phone approved.'] },
  { n: 52, frame: 'G0', slug: 'only-linked-phone', what: '"Lost a phone?" on the only linked phone', words: "the plan's words, PROPOSED placement", draw: (s) => {
    let y = myDevices(s)
    y = s.heading('Lost a phone?', y)
    y = s.body('This is your only linked phone. If you lose it, Keyring cannot recover management of your VTA yet. Link a second device to be safe.', y + 8)
    propose(s, y + 12, (yy) => s.tertiaryButton('Link a second device', yy))
  }, omits: { primary: 'an information line on the existing card (§6.9); no main action in the plan.' }, notes: ['The new line (G0, §6.9). GAP (US-26): it asks the person to link a second device but offers no way. PROPOSED: a link to the existing linking flow, if one is reachable from here.'] },
  // ---- Flow H: guided start
  { n: 53, frame: 'H2w', slug: 'first-request', what: 'Guided start, waiting for the first request', words: 'PROPOSED words', draw: (s) => {
    s.header('<title>', { placeholder: '<title>', assumed: 'the plan gives this page no title.' })
    s.tabBar('myAgent')
    const y = propose(s, TOP, (yy) => s.body('Open the demo assistant page and scan its code. Its request will show here.', yy))
    spinner(s, CONTENT_X + CONTENT_W / 2, y + 60)
    propose(s, BOTTOM - 62, (yy) => { const b = s.primaryButton('Scan', yy + 2); return s.tertiaryButton('Skip', b + 2) })
  }, notes: [TAB_NOTE, 'GAP (US-15): Flow H says the guided start "asks the demo client for a first low-risk request", but Keyring has no channel to a client (§1.5); the client must ask the VTA after a scan (Flow A). PROPOSED: this page between H1b and H2.', 'Question: how does the first request start?'] },
  { n: 54, frame: 'H3p', slug: 'practice-revoke', what: 'Guided start, the practice revoke prompt', words: 'PROPOSED words', draw: (s) => {
    s.header('<title>', { placeholder: '<title>', assumed: 'the plan gives this page no title.' })
    s.tabBar('myAgent')
    propose(s, TOP, (yy) => s.body('Now end the access you just gave. Revoke "<client>".', yy))
    s.primaryButton('Revoke', BOTTOM)
  }, notes: [TAB_NOTE, 'GAP (US-15): between "Approved." (H2) and the revoke sheet (H3) nothing tells the person to practise a revoke. PROPOSED words; "Revoke" opens the sheet of D1. Where "Done" on screen 09 leads at the end is not said either.'] },
  // ---- Flow I: keys (not in this plan)
  { n: 55, frame: 'I1', slug: 'keys-loading', what: 'Keys on your VTA, loading', words: "the plan's words", draw: (s) => {
    s.header('Keys on your VTA'); s.tabBar('myAgent'); loading(s)
  }, omits: { primary: 'read-only (§6.8).' }, notes: [TAB_NOTE, NOT_IN_PLAN, SPIN] },
  { n: 56, frame: 'I2n', slug: 'no-other-keys', what: 'Keys on your VTA, empty', words: "the plan's words", draw: (s) => {
    s.header('Keys on your VTA'); s.tabBar('myAgent'); s.body('No other keys yet.', TOP)
  }, omits: { primary: 'read-only (§6.8).' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The empty state (§6.8); screen 15 shows it only as a note.'] },
  { n: 57, frame: 'I1e', slug: 'keys-not-loaded', what: 'Keys on your VTA, not loaded', words: "the plan's words", draw: (s) => {
    s.header('Keys on your VTA'); s.tabBar('myAgent'); notLoaded(s)
  }, notes: [TAB_NOTE, NOT_IN_PLAN, '"Try again" lists again.'] },
  // ---- Flow J: the closed-app alert
  { n: 58, frame: 'J1', slug: 'closed-app-alert', what: 'The closed-app alert on the lock screen', words: "the plan's words", draw: (s) => {
    s.parts.push(`<rect x="${PX}" y="${PY}" width="${PW}" height="${PH}" fill="#2B2733"/>`)
    s.parts.push(`<text x="${PX + PW / 2}" y="${PY + 150}" font-family="system-ui, sans-serif" font-size="64" font-weight="300" fill="#FFFFFF" text-anchor="middle">9:41</text>`)
    const y = PY + 230
    s.parts.push(`<rect x="${PX + 14}" y="${y}" width="${PW - 28}" height="96" rx="18" fill="#FFFFFF" fill-opacity="0.85"/>`)
    s.parts.push(`<rect x="${PX + 28}" y="${y + 14}" width="22" height="22" rx="5" fill="${INK}"/>`)
    s.text('TESSERO KEYRING', y + 14, { size: 12, x: PX + 58, width: 200, color: '#3A3A3A' })
    s.text('A request is waiting for your answer. Open Keyring to see it.', y + 42, { size: 15, x: PX + 28, width: PW - 56, lineHeight: 19, color: '#111111' })
  }, omits: { title: 'the OS lock screen, not a Keyring screen (J1).', tabBar: 'the OS lock screen (J1).', primary: 'the OS lock screen; tapping the alert opens the request (J1).' }, notes: ['7.15. The alert\'s words are §6.9\'s; it names no tool because it shows on the lock screen. The app name line and the lock screen are the OS\'s, drawn plainly.', 'Tapping opens screen 01, 16, 26 or 05.'] },
  // ---- Flow K: what tools added (not in this plan)
  { n: 59, frame: 'K0s', slug: 'write-approved', what: 'Approved, a write grant', words: "the plan's words", draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    const y = s.heading('Approved.', TOP)
    s.body('<client> can read and add notes to what is listed until <time>.', y + 8)
    s.primaryButton('Done', BOTTOM)
  }, notes: [TAB_NOTE, NOT_IN_PLAN, 'Screen 03 with the write variant\'s body (§6.2).'] },
  { n: 60, frame: 'K1', slug: 'added-loading', what: 'What tools added, loading', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent'); loading(s)
  }, omits: { primary: 'a list; a row opens its sheet (§6.10).' }, notes: [TAB_NOTE, NOT_IN_PLAN, SPIN] },
  { n: 61, frame: 'K1e', slug: 'added-not-loaded', what: 'What tools added, not loaded', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent'); notLoaded(s)
  }, notes: [TAB_NOTE, NOT_IN_PLAN, '"Try again" reads again.'] },
  { n: 62, frame: 'K2n', slug: 'nothing-to-review', what: 'What tools added, empty', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent'); s.body('Nothing to review. Notes a tool adds show here.', TOP)
  }, omits: { primary: 'nothing to review (§6.10).' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The empty state (§6.10); screen 22 shows it only as a note.'] },
  { n: 63, frame: 'K2h', slug: 'only-you-sheet', what: 'What tools added, the sheet of a note only the person can see', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    addedRows(s, TOP)
    s.bottomSheet((q, y) => {
      y = q.body('<note>', y)
      y = q.body('Added by <client>', y + 8)
      y = q.body('Only you can see this.', y + 4, MUTED)
      const b = q.primaryButton('Add to my profile', y + 16)
      return q.secondaryButton('Reject', b + 12)
    })
  }, notes: [TAB_NOTE, NOT_IN_PLAN, 'US-31: an agent\'s inference, withheld from every tool (§3.10). Screen 22 names this variant only in a note. "Only you can see this." in the sheet is PROPOSED placement.'] },
  { n: 64, frame: 'K3w', slug: 'saving', what: 'What tools added, sending', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    addedRows(s, TOP)
    s.bottomSheet((q, y) => {
      y = q.body('<note>', y)
      y = q.body('Added by <client>', y + 8)
      y = q.body('Saving…', y + 12, MUTED)
      const b = disabled(q, 'Confirm', y + 14)
      return disabled(q, 'Reject', b + 12, 'secondary')
    })
  }, omits: { primary: 'both actions disabled while sending, "Saving…" (§6.10); drawn greyed.' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'confirmEntry sends hcp/entries/confirm 0.1 with the version shown.'] },
  { n: 65, frame: 'K3c', slug: 'confirmed', what: 'What tools added, confirmed', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    const y = propose(s, TOP, (yy) => s.body('Confirmed. Tools that can read it see that you confirmed it.', yy))
    s.layerRow('<note>', y + 8, { muted: 'Added by <client>' })
  }, omits: { primary: 'a list; a row opens its sheet (§6.10).' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The row has left the list. Where the line shows (here, above the list) and for how long is PROPOSED.'] },
  { n: 66, frame: 'K3r', slug: 'rejected', what: 'What tools added, rejected', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    const y = propose(s, TOP, (yy) => s.body('Rejected. The note was deleted.', yy))
    s.layerRow('<note>', y + 8, { muted: 'Added by <client>' })
  }, omits: { primary: 'a list; a row opens its sheet (§6.10).' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The VTA sets the entry deleted. Placement of the line is PROPOSED. Reject asks nothing first: see the gap list.'] },
  { n: 67, frame: 'K3g', slug: 'note-gone', what: 'What tools added, the note is gone', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    s.bottomSheet((q, y) => {
      y = q.body('This note is no longer there.', y)
      return q.primaryButton('Done', y + 16)
    })
  }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The tool withdrew it meanwhile; "Done" lists again (K1).'] },
  { n: 68, frame: 'K3e', slug: 'not-confirmed', what: 'What tools added, answer not confirmed', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    s.bottomSheet((q, y) => {
      y = q.errorNotice("We couldn't confirm your answer.", y, 'Look at the note again before choosing.')
      return q.primaryButton('Look again', y + 16)
    })
  }, notes: [TAB_NOTE, NOT_IN_PLAN, '"same notice as 06" (K3e). "Look again" lists the notes from the VTA and sends nothing again.'] },
  { n: 69, frame: 'K4', slug: 'add-to-profile', what: '"Add to my profile?"', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    s.bottomSheet((q, y) => {
      y = q.heading('Add to my profile?', y)
      q.parts.push(`<rect x="${CONTENT_X}" y="${y + 10}" width="${CONTENT_W}" height="70" rx="8" fill="#FFFFFF" stroke="${MUTED}" stroke-width="1"/>`)
      q.text('<note>', y + 20, { x: CONTENT_X + 12, width: CONTENT_W - 24 })
      y = q.text('Apps and schools you approve will be able to read it.', y + 92, { size: 16, lineHeight: 21 })
      y = q.text('You can change the words before you add it.', y + 6, { size: 14, color: MUTED })
      const b = q.primaryButton('Add', y + 14)
      return q.secondaryButton("Don't add", b + 12)
    })
  }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The existing AddToProfileSheet. Title and buttons are the plan\'s; the two lines are the sheet\'s existing en.json strings, not the plan\'s (the first says "Apps and schools", schools-demo words).'] },
  { n: 70, frame: 'K4s', slug: 'added', what: 'What tools added, added to the profile', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    const y = propose(s, TOP, (yy) => s.body('Added to your profile.', yy))
    s.layerRow('<note>', y + 8, { muted: 'Added by <client>' })
  }, omits: { primary: 'a list; a row opens its sheet (§6.10).' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'The copy is written, listed back, and only then the original withdrawn. GAP: the existing sheet\'s own done line reads "Added. It\'s under Notes about you."; two done lines.'] },
  { n: 71, frame: 'K4e', slug: 'not-added', what: '"Add to my profile?", not saved', words: "the plan's words", draw: (s) => {
    s.header('What tools added'); s.tabBar('myAgent')
    s.bottomSheet((q, y) => {
      y = q.heading('Add to my profile?', y)
      y = q.body("Couldn't add it. Nothing was sent. Try again.", y + 10)
      const b = q.primaryButton('Add', y + 16)
      return q.secondaryButton("Don't add", b + 12)
    })
  }, notes: [TAB_NOTE, NOT_IN_PLAN, '"the existing not-saved line of the sheet" (K4e): en.json AddToProfileFailed. The original is kept. GAP: the sheet\'s other line, "Your VTA didn\'t answer, so we don\'t know if it was added.", has no frame here.'] },
  // ---- US-34: which model provider reads
  { n: 72, frame: 'A3m', slug: 'model-providers', what: 'Approve, naming the model providers', words: 'PROPOSED words', draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    let y = approveRows(s, TOP, 'For <n> hours')
    y = propose(s, y + 2, (yy) => s.layerRow('Answers with', yy, { muted: '<provider>, <provider>' }))
    s.text(APPROVE_NOTICE, y + 2, { size: 15, lineHeight: 20 })
    const b = s.primaryButton('Approve', BOTTOM - 56)
    s.secondaryButton('Decline', b + 12)
  }, notes: [TAB_NOTE, 'GAP (US-34): the tool switches between two model providers under one grant, so what it reads reaches either; the approve screen names neither. PROPOSED row, if the client states them; question below. The notice is set at 15 to fit.'] },
  // ---- US-5: a request Keyring refuses ("refused as today", §3.2)
  { n: 73, frame: 'B1r', slug: 'refused-term', what: 'Approve, a request whose term Tessero Keyring refuses', words: 'PROPOSED words', draw: (s) => {
    s.header('Approve a request'); s.tabBar('myAgent')
    s.errorNotice('"<client>" asked for access ending at a time Tessero Keyring can\'t approve, so it was declined.', TOP)
    s.primaryButton('Done', BOTTOM)
  }, notes: [TAB_NOTE, 'GAP (US-5): 7.2 refuses a one-use term over 60 minutes, and §3.2 a non-temporary term or one over 24 h "as today", but §6 has no words. Drawn with the existing ApproveBadTerm string (hcp/copy.ts, itself marked PROPOSED there); "Done" is PROPOSED.'] },
  // ---- not in this plan: the rows the unscheduled screens would add to screens 10 and 22 (Appendix)
  { n: 74, frame: 'M0', slug: 'my-agent-home-not-in-plan', what: 'Not in this plan: My Agent home with the key view and notes rows', words: "the plan's words, PROPOSED placement", draw: (s) => {
    s.header('My Agent', { assumed: 'the plan names "the My Agent home" but not its title; the tab reads "AI agents" when agent connect is on.' })
    s.tabBar('myAgent')
    let y = s.placeholder(TOP, [CONTENT_W * 0.6, CONTENT_W * 0.45])
    y = navRow(s, 'Who can read it', y + 10)
    y = navRow(s, 'Safety settings', y)
    y = navRow(s, 'Activity', y)
    propose(s, y, (yy) => navRow(s, 'What tools added', navRow(s, 'Keys on your VTA', yy)))
  }, omits: { primary: 'a home of rows; each opens its screen.' }, notes: [TAB_NOTE, NOT_IN_PLAN, 'Screen 10 with "Keys on your VTA" (§6.8) and "What tools added" (§6.10). Their place is PROPOSED.'] },
  { n: 75, frame: 'D0d', slug: 'grant-details-not-in-plan', what: 'Not in this plan: a write grant\'s details with "What it added"', words: "the plan's words, PROPOSED placement", draw: (s) => {
    detailsBehind(s)
    let y = s.placeholder(TOP, [CONTENT_W * 0.7, CONTENT_W * 0.5, CONTENT_W * 0.6])
    rule(s, y + 10)
    y = navRow(s, 'Activity', y + 18)
    propose(s, y, (yy) => navRow(s, 'What it added', yy))
    s.primaryButton('Revoke', BOTTOM)
  }, notes: [TAB_NOTE, NOT_IN_PLAN, 'Screen 22 with "What it added" (§6.10), shown for a write grant. Its place is PROPOSED.'] },
]

// ---------------------------------------------------------------- web frames (the demo assistant page, the community's member portal)
const WW = 1440, WH = 900, WACC = '#3E63DD', WINK = '#1F2328', WMUTE = '#6B7280', WLINE = '#E5E7EB'
const wwrap = (s: string, max: number, size: number): string[] => {
  const out: string[] = []; let line = ''
  for (const w of s.split(' ')) { const n = line ? `${line} ${w}` : w; if (line && n.length * size * 0.53 > max) { out.push(line); line = w } else line = n }
  if (line) out.push(line); return out
}
class Web {
  parts: string[] = []
  text(s: string, x: number, y: number, o: { size?: number; bold?: boolean; color?: string; width?: number } = {}): number {
    const size = o.size ?? 16, lh = Math.round(size * 1.45), lines = wwrap(s, o.width ?? 1000, size)
    this.parts.push(`<text x="${x}" y="${y + size}" font-size="${size}"${o.bold ? ' font-weight="700"' : ''} fill="${o.color ?? WINK}">${lines.map((l, i) => `<tspan x="${x}" ${i ? `dy="${lh}"` : ''}>${esc(l)}</tspan>`).join('')}</text>`)
    return y + size + (lines.length - 1) * lh + 10
  }
  button(label: string, x: number, y: number, kind: 'fill' | 'line' = 'fill'): number {
    const w = label.length * 8.6 + 32
    this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="36" rx="6" fill="${kind === 'fill' ? WACC : '#FFFFFF'}" stroke="${WACC}"/>`,
      `<text x="${x + w / 2}" y="${y + 23}" font-size="15" font-weight="600" fill="${kind === 'fill' ? '#FFFFFF' : WACC}" text-anchor="middle">${esc(label)}</text>`)
    return x + w + 14
  }
  box(x: number, y: number, w: number, h: number, stroke = WLINE, fill = '#FFFFFF'): void { this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}"/>`) }
  qr(x: number, y: number): void {
    this.box(x, y, 170, 170, WINK)
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i * 5 + j * 3 + i * j) % 4 < 2) this.parts.push(`<rect x="${x + 12 + i * 21}" y="${y + 12 + j * 21}" width="17" height="17" fill="${WINK}"/>`)
  }
  note(s: string, y: number): void {
    this.parts.push(`<rect x="40" y="${y}" width="${WW - 80}" height="64" rx="8" fill="#FFF8F1" stroke="${ASSUMED}" stroke-dasharray="5 4"/>`)
    this.text(s, 56, y + 12, { size: 14, color: '#7A3B00', width: WW - 140 })
  }
}
const page = (title: string, url: string, site: string, body: (w: Web) => void): string => {
  const w = new Web()
  w.parts.push(`<rect width="${WW}" height="${WH}" fill="#F7F7F8"/>`, `<rect width="${WW}" height="52" fill="#E9E9EC"/>`,
    ...[0, 1, 2].map((i) => `<circle cx="${24 + i * 20}" cy="26" r="6" fill="#C9C9CF"/>`),
    `<rect x="110" y="12" width="${WW - 220}" height="28" rx="14" fill="#FFFFFF"/>`)
  w.text(url, 130, 15, { size: 14, color: WMUTE })
  w.parts.push(`<rect y="52" width="${WW}" height="64" fill="#FFFFFF"/><line x1="0" y1="116" x2="${WW}" y2="116" stroke="${WLINE}"/>`)
  w.text(site, 120, 72, { size: 20, bold: true })
  body(w)
  return [`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${WH}" viewBox="0 0 ${WW} ${WH}" font-family="system-ui, sans-serif">`,
    `  <title>${esc(title)}</title>`, `  <desc>Plain web frame for agent_access_subtask.md; every word on the page is PROPOSED unless the note says otherwise. SVG 1.1 presentation subset.</desc>`,
    ...w.parts.map((p) => `  ${p}`), '</svg>', ''].join('\n')
}
const DEMO = 'Demo assistant', DURL = 'localhost:<port>/assistant'
type WF = { n: number; frame: string; slug: string; what: string; svg: string }
const WEB: WF[] = [
  { n: 1, frame: 'A1', slug: 'demo-page-code', what: 'The demo page shows its code', svg: page('PROPOSED drawing · web 01 A1: the demo assistant page shows the code Tessero Keyring scans (agent access §6.1 Flow A; PROPOSED words)', DURL, DEMO, (w) => {
    let y = w.text('Use your own context', 120, 160, { size: 28, bold: true })
    y = w.text('Scan this code with Tessero Keyring. Tessero Keyring gives this page only your VTA\'s address; your VTA then asks you to approve what this page may read.', 120, y + 6, { size: 17, width: 760 })
    w.qr(120, y + 16)
    w.text('Asks for: <categories> · For: <purpose> · For <n> hours', 120, y + 206, { size: 16, color: WMUTE })
    w.note('PROPOSED: the plan gives the page no words (7.5). The request rows are the ones Tessero Keyring shows on screen 01. Needed by US-2: the entry of the one-scan start (A1).', 760)
  }) },
  { n: 2, frame: 'A2s', slug: 'demo-page-waiting', what: 'The demo page waits for the approval', svg: page('PROPOSED drawing · web 02 A2s→A3: the demo page after the address arrives, waiting for the VTA (agent access §6.1 Flow A; PROPOSED words)', DURL, DEMO, (w) => {
    let y = w.text('Waiting for your approval', 120, 160, { size: 28, bold: true })
    y = w.text('We asked your VTA for <categories>, for <purpose>, for <n> hours. Approve or decline it in Tessero Keyring.', 120, y + 6, { size: 17, width: 760 })
    w.parts.push(`<circle cx="150" cy="${y + 50}" r="20" fill="none" stroke="${WLINE}" stroke-width="5"/><path d="M150 ${y + 30} a20 20 0 0 1 20 20" fill="none" stroke="${WACC}" stroke-width="5"/>`)
    w.text('Declined or expired: nothing was shared.', 120, y + 96, { size: 16, color: WMUTE })
    w.note('PROPOSED: what the page shows between A2s ("Go back to the site for the next step") and the person\'s answer. The page learns the answer from the VTA, never from Keyring (§1.5).', 760)
  }) },
  { n: 3, frame: 'D3', slug: 'refused-after-revoke', what: 'Two demo page instances after one is revoked', svg: page('PROPOSED drawing · web 03 D3: two instances of the demo page after one is revoked, one refused, one still reading (agent access §6.1 Flow D, US-9, US-21; PROPOSED words)', DURL, DEMO, (w) => {
    w.box(80, 150, 620, 560); w.box(740, 150, 620, 560)
    let y = w.text('<client>', 110, 176, { size: 20, bold: true })
    y = w.text('Your VTA refused this request: access was revoked.', 110, y + 6, { size: 17, color: '#B42318', width: 540 })
    y = w.text('VTA answer: invalid-token', 110, y, { size: 14, color: WMUTE })
    w.text('Revocation notice received at <time>. Copies of what was read have been discarded.', 110, y + 8, { size: 15, width: 540 })
    y = w.text('<second client>', 770, 176, { size: 20, bold: true })
    y = w.text('Read <category> under its own grant.', 770, y + 6, { size: 17, width: 540 })
    w.text('Answer: <the model\'s answer>', 770, y + 4, { size: 16, color: WMUTE, width: 540 })
    w.note('PROPOSED: 7.5 has the page "after revoke shows the refusal" and log the notice; 7.13 has a second instance keep reading. The words are PROPOSED; "invalid-token" is HCP\'s code (§6.1 D3).', 750)
  }) },
  { n: 4, frame: 'C3', slug: 'share-never-refused', what: 'The demo page refuses under "Share: Never"', svg: page('PROPOSED drawing · web 04 C3: the demo page refuses to share under the person\'s "Share: Never" (agent access 7.9, US-22; PROPOSED words)', DURL, DEMO, (w) => {
    let y = w.text('Share this summary', 120, 160, { size: 28, bold: true })
    w.box(120, y + 8, 900, 120, '#F04438', '#FEF3F2')
    w.text('Not shared. Your safety settings say Share: Never, and this page follows your rules.', 144, y + 26, { size: 18, bold: true, color: '#B42318', width: 840 })
    w.text('Change it in Tessero Keyring, Safety settings, if you want this page to share.', 144, y + 82, { size: 16, color: WMUTE, width: 840 })
    w.note('PROPOSED: 7.9 says the page "refuses to share and says why"; the plan gives no words. "Share", "Never" and "Safety settings" are the plan\'s; the rest is PROPOSED. What "share" means on this page is not defined (gap).', 760)
  }) },
  { n: 5, frame: 'A4', slug: 'two-providers', what: 'The demo page with two model providers', svg: page('PROPOSED drawing · web 05 A4: the demo page answering with either of two model providers under one grant (agent access 7.16, US-34; PROPOSED words)', DURL, DEMO, (w) => {
    let y = w.text('Ask about your context', 120, 160, { size: 28, bold: true })
    w.text('Model', 120, y + 10, { size: 15, color: WMUTE })
    w.box(190, y + 2, 220, 38, WACC); w.text('<provider> ▾', 206, y + 12, { size: 16 })
    y = w.text('Answered with <provider>, from what your VTA let this page read (one grant, until <time>).', 120, y + 64, { size: 17, width: 900 })
    w.box(120, y + 4, 900, 140); w.text('<the model\'s answer>', 140, y + 24, { size: 16, color: WMUTE })
    w.note('PROPOSED: 7.16 adds "a selector between two providers"; the plan gives no words. GAP: the person approved the tool, not the providers that receive what it read; Keyring names neither (proposed 72).', 760)
  }) },
  { n: 6, frame: 'F1', slug: 'portal-code', what: 'The community\'s member portal shows a sign-in code', svg: page('PROPOSED drawing · web 06 F1: the lab community\'s member portal shows the sign-in code (agent access §6.1 Flow F, US-20; PROPOSED words)', 'localhost:<port>/portal/sign-in', '<community> member portal', (w) => {
    let y = w.text('Sign in with Tessero Keyring', 120, 160, { size: 28, bold: true })
    y = w.text('Scan this code with Tessero Keyring, then type the number below on your phone.', 120, y + 6, { size: 17, width: 760 })
    w.qr(120, y + 10)
    w.text('42', 340, y + 60, { size: 56, bold: true })
    w.text('Back to Demo assistant after you approve.', 120, y + 200, { size: 15, color: WMUTE })
    w.note('PROPOSED: the VTC member portal, not Keyring and not the page, is the relying party (§3.8). Its words are the portal\'s own; "42" stands for the two-digit number F3 asks for.', 760)
  }) },
  { n: 7, frame: 'F5', slug: 'signed-in-member', what: 'The demo page shows the signed-in member', svg: page('PROPOSED drawing · web 07 F5: the demo page shows the member the community reports (agent access 7.6, US-20; PROPOSED words)', DURL, DEMO, (w) => {
    w.text('Signed in as <member>, a member of <community>', 900, 82, { size: 15, color: WMUTE })
    let y = w.text('Welcome back, <member>', 120, 160, { size: 28, bold: true })
    y = w.text('<community> told this page who you are. Tessero Keyring sent this page nothing.', 120, y + 6, { size: 17, width: 760 })
    w.button('Use my context', 120, y + 14)
    w.note('PROPOSED: 7.6 accepts "the page then shows the member the VTC reports" (memberProof(), /v1/member/me). Under the fallback it shows the VTA that answered its grant instead.', 760)
  }) },
  { n: 8, frame: 'B1s', slug: 'action-refused-at-use', what: 'The demo page\'s action refused after a revoke', svg: page('PROPOSED drawing · web 08 B1s→D3: an approved action revoked before use, refused at its use (agent access 7.4, US-12; PROPOSED words)', DURL, DEMO, (w) => {
    let y = w.text('Submit the form to <recipient>', 120, 160, { size: 28, bold: true })
    w.box(120, y + 8, 900, 110, '#F04438', '#FEF3F2')
    w.text('Not sent. Your VTA refused: the approval was revoked before this page used it.', 144, y + 26, { size: 18, bold: true, color: '#B42318', width: 840 })
    w.text('VTA answer: invalid-token. Nothing was read and nothing was sent.', 144, y + 74, { size: 15, color: WMUTE, width: 840 })
    w.note('PROPOSED: the lab journey\'s action leg revokes one approved action before use and records the refusal (7.4). Activity shows the approval and the revoke with no read (proposed 35).', 760)
  }) },
]

// ---------------------------------------------------------------- write
export const KFILE = (k: K): string => `${String(k.n).padStart(2, '0')}-${k.slug}.svg`
export const WFILE = (w: WF): string => `${String(w.n).padStart(2, '0')}-${w.slug}.svg`
export const FRAMES = { K: K.map((k) => ({ n: k.n, frame: k.frame, file: KFILE(k), what: k.what, words: k.words })), W: WEB.map((w) => ({ n: w.n, frame: w.frame, file: WFILE(w), what: w.what })) }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(WEB_OUT, { recursive: true })
  for (const dir of [OUT, WEB_OUT]) for (const f of fs.readdirSync(dir)) if (/^\d{2}-.*\.svg$/.test(f)) fs.unlinkSync(path.join(dir, f))
  const seen = new Set<number>()
  for (const k of K) {
    if (seen.has(k.n)) throw new Error(`duplicate ${k.n}`)
    seen.add(k.n)
  }
  writeMockups(OUT, K.map((k): Mockup => ({ file: KFILE(k), title: `PROPOSED drawing · ${k.frame}: ${k.what} (agent access §6.1; ${k.words})`, draw: k.draw, notes: k.notes, omits: k.omits ?? {} })))
  for (const w of WEB) {
    if (/<style|<script|foreignObject|href/.test(w.svg)) throw new Error(`${WFILE(w)}: outside the SVG 1.1 presentation subset`)
    fs.writeFileSync(path.join(WEB_OUT, WFILE(w)), w.svg)
  }
  console.log(`${K.length} Tessero Keyring frames → ${OUT}; ${WEB.length} web frames → ${WEB_OUT}`)
}
