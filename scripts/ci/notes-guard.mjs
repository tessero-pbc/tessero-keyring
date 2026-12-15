// Refuse a store build whose tester notes were not updated for it.
//
//   node scripts/ci/notes-guard.mjs
//
// Since the last staging tag, if something that ships in the app changed but what testers read in a release-notes
// file did not, testers would read the previous build's notes (build 208 went out with no notes of its own this way).
// The build stops here, before any build minutes, and says which file to update. ALLOW_UNCHANGED_NOTES=true (the
// workflow's notes_unchanged_ok input) lets a build through anyway, with a warning: for a rebuild or a build only we
// will see. No staging tag yet, or nothing shipped changed since it, passes.
//
// What ships: app/ (its hosted link sites aside), the packages the app bundles (app/package.json's workspace
// dependencies), the root package.json, yarn.lock and .yarn/patches/; tests, mocks, docs and tool configs aside.
// "Updated" means the notes a tester reads differ: the file's lines other than its `#` instructions.
// It cannot tell whether new notes describe this build rather than an older one; that stays with whoever writes them.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export const NOTES_FILES = ['.github/testflight/whats-new.md', '.github/play/whats-new.md']
const ROOT_SHIPPED = ['package.json', 'yarn.lock', '.yarn/patches']
const NOT_SHIPPED = new RegExp(
  [
    '(^|/)(__tests__|__mocks__|e2e|testing|fixtures)/',
    '\\.test\\.[cm]?[jt]sx?$',
    '\\.md$',
    '^app/(universal-link-site|witness-link-site)/',
    '^packages/[^/]+/scripts/',
    '(^|/)(jest|babel\\.jest)\\.config\\.[cm]?[jt]s$',
    '(^|/)\\.?(eslintrc|prettierrc)[^/]*$',
    '(^|/)(\\.eslintignore|\\.prettierignore)$',
  ].join('|')
)

const git = (cwd, ...args) => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

const buildOf = (tag) => Number(/-(\d+)$/.exec(tag)?.[1] ?? NaN)

/** The packages the app bundles: app/package.json's `@bifold/*` workspace dependencies, as packages/<name>. */
export function bundledPackages(cwd) {
  try {
    const pkg = JSON.parse(git(cwd, 'show', 'HEAD:app/package.json'))
    const deps = { ...pkg.dependencies, ...pkg.devDependencies }
    return Object.entries(deps)
      .filter(([name, range]) => name.startsWith('@bifold/') && String(range).startsWith('workspace:'))
      .map(([name]) => `packages/${name.slice('@bifold/'.length)}`)
  } catch {
    return []
  }
}

/** What a tester reads in a notes file at `rev`: its lines other than `#` instructions, trimmed. */
const notesAt = (cwd, rev, file) =>
  git(cwd, 'show', `${rev}:${file}`)
    .split(/\r?\n/)
    .filter((line) => !/^\s*#/.test(line))
    .join('\n')
    .trim()

/** What changed since the last staging tag: the tag, shipped files, the notes left as they were, and a newer tag. */
export function notesCheck(cwd = process.cwd()) {
  const tag = git(cwd, 'describe', '--tags', '--abbrev=0', '--match', 'staging-v*', 'HEAD')
  const newest = git(cwd, 'tag', '--list', 'staging-v*')
    .split('\n')
    .filter(Boolean)
    .sort((a, b) => buildOf(b) - buildOf(a))[0]
  const newerTag = newest && newest !== tag && (!tag || buildOf(newest) > buildOf(tag)) ? newest : ''
  if (!tag) return { tag: '', newerTag, appChanges: [], staleNotes: [] }
  const paths = ['app', ...bundledPackages(cwd), ...ROOT_SHIPPED]
  const appChanges = git(cwd, 'diff', '--name-only', `${tag}..HEAD`, '--', ...paths)
    .split('\n')
    .filter((path) => path && !NOT_SHIPPED.test(path))
  const staleNotes = NOTES_FILES.filter((file) => notesAt(cwd, tag, file) === notesAt(cwd, 'HEAD', file))
  return { tag, newerTag, appChanges, staleNotes }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { tag, newerTag, appChanges, staleNotes } = notesCheck()
  const allowed = process.env.ALLOW_UNCHANGED_NOTES === 'true'
  const stop = (message) => {
    if (allowed) {
      console.log(`::warning::${message} Going ahead: notes_unchanged_ok is set.`)
    } else {
      console.log(`::error::${message}`)
      process.exit(1)
    }
  }
  if (newerTag) {
    stop(
      `${newerTag} is newer than ${tag || 'any staging tag'} but is not in this branch's history, so the notes ` +
        'cannot be compared with the last build. Build from a branch that contains it.'
    )
  }
  if (!tag) {
    console.log('No staging tag yet: nothing to compare the notes against.')
  } else if (appChanges.length === 0) {
    console.log(`Nothing that ships changed since ${tag}: the notes can stay as they are.`)
  } else if (staleNotes.length === 0) {
    console.log(`The app changed since ${tag}, and the notes in both files changed too.`)
  } else {
    const shown =
      appChanges.slice(0, 5).join(', ') + (appChanges.length > 5 ? `, and ${appChanges.length - 5} more` : '')
    stop(
      `The app changed since ${tag} (${shown}), but the notes in ${staleNotes.join(' and ')} did not, so testers ` +
        "would read the previous build's notes. Update the notes in a pull request before building, or run again " +
        'with notes_unchanged_ok for a rebuild or a build only we will see.'
    )
  }
}
