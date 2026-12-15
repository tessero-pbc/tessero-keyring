// Print a release's own tester notes: the whats-new file without its `#` instruction lines.
//
//   node scripts/ci/release-notes.mjs <file> <max characters>
//
// The file is used for every build, changed since the last one or not: builds of the same release share its notes,
// and an unchanged file says more to a tester than a commit message does. An unchanged file gets a warning, in case
// the new build needed new notes. Prints nothing when the file is missing or holds no notes; the caller falls back.
// Notes go to stdout; warnings go to stderr, where GitHub still reads them.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function notesFrom(text, max) {
  const notes = text
    .split(/\r?\n/)
    .filter((line) => !/^\s*#/.test(line))
    .join('\n')
    .trim()
  const characters = [...notes]
  if (characters.length <= max) return { notes, cut: false }
  return { notes: `${characters.slice(0, max - 1).join('').trimEnd()}…`, cut: true }
}

const git = (...args) => {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

/** The newest staging tag before HEAD, when `file` has no commit since it; otherwise ''. */
export function unchangedSince(file) {
  const tag = git('describe', '--tags', '--abbrev=0', '--match', 'staging-v*', 'HEAD^')
  return tag && !git('log', '-1', '--format=%H', `${tag}..HEAD`, '--', file) ? tag : ''
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, limit] = process.argv.slice(2)
  const max = Number(limit)
  if (!file || !Number.isInteger(max) || max < 2) {
    console.error('usage: release-notes.mjs <file> <max characters>')
    process.exit(2)
  }
  const { notes, cut } = existsSync(file) ? notesFrom(readFileSync(file, 'utf8'), max) : { notes: '', cut: false }
  if (notes) {
    console.error(`using ${file}`)
    if (cut) console.error(`::warning file=${file}::The notes are longer than ${max} characters and were cut.`)
    const tag = unchangedSince(file)
    if (tag) console.error(`::warning file=${file}::The notes have not changed since ${tag}; this build reuses them.`)
    process.stdout.write(`${notes}\n`)
  } else {
    console.error(`::warning::${file} holds no notes; falling back to the commits.`)
  }
}
