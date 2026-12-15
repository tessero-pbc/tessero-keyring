// Refuse a store build whose tester notes were not updated for it.
//
//   node scripts/ci/notes-guard.mjs
//
// Since the last staging tag, if the app's code changed (app/ or packages/, tests aside) but a release-notes file did
// not, testers would read the previous build's notes, as happened with build 210. The build stops here, before any
// build minutes, and says which file to update. ALLOW_UNCHANGED_NOTES=true (the workflow's notes_unchanged_ok input)
// lets a build through anyway, with a warning: for a rebuild or a build only we will see. No staging tag yet, or no
// app change since it, passes.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export const NOTES_FILES = ['.github/testflight/whats-new.md', '.github/play/whats-new.md']
const APP_PATHS = ['app', 'packages']
const NOT_SHIPPED = /(^|\/)(__tests__|__mocks__|e2e)\/|\.test\.[cm]?[jt]sx?$/

const git = (cwd, ...args) => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

/** What changed since the last staging tag: the tag, shipped app files, and the notes files left untouched. */
export function notesCheck(cwd = process.cwd()) {
  const tag = git(cwd, 'describe', '--tags', '--abbrev=0', '--match', 'staging-v*', 'HEAD')
  if (!tag) return { tag: '', appChanges: [], staleNotes: [] }
  const appChanges = git(cwd, 'diff', '--name-only', `${tag}..HEAD`, '--', ...APP_PATHS)
    .split('\n')
    .filter((path) => path && !NOT_SHIPPED.test(path))
  const staleNotes = NOTES_FILES.filter((file) => !git(cwd, 'log', '-1', '--format=%H', `${tag}..HEAD`, '--', file))
  return { tag, appChanges, staleNotes }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { tag, appChanges, staleNotes } = notesCheck()
  if (!tag) {
    console.log('No staging tag yet: nothing to compare the notes against.')
  } else if (appChanges.length === 0) {
    console.log(`No app code changed since ${tag}: the notes can stay as they are.`)
  } else if (staleNotes.length === 0) {
    console.log(`The app changed since ${tag}, and both notes files were updated.`)
  } else {
    const shown = appChanges.slice(0, 5).join(', ') + (appChanges.length > 5 ? `, and ${appChanges.length - 5} more` : '')
    const message =
      `The app changed since ${tag} (${shown}), but ${staleNotes.join(' and ')} did not, so testers would read the ` +
      'previous build\'s notes. Update the notes in a pull request before building, or run again with ' +
      'notes_unchanged_ok for a rebuild or a build only we will see.'
    if (process.env.ALLOW_UNCHANGED_NOTES === 'true') {
      console.log(`::warning::${message} Going ahead: notes_unchanged_ok is set.`)
    } else {
      console.log(`::error::${message}`)
      process.exit(1)
    }
  }
}
