// The few GitHub REST calls vti-sync.mjs makes (docs/plans/vti-keyring-sync-plan.md §3.4). There is deliberately no
// merge call: the job proposes, and a maintainer merges.
//
// Reads work without a token on a public repository; writes need one. The token is sent in a header and never
// printed.

const API = 'https://api.github.com'

export function githubClient({ repo, token, fetchImpl = globalThis.fetch }) {
  async function call(method, path, body) {
    const res = await fetchImpl(`${API}/repos/${repo}${path}`, {
      method,
      headers: {
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!res.ok) throw new Error(`GitHub ${method} ${path}: ${res.status} ${await res.text()}`)
    return res.json()
  }

  return {
    /** Pull requests from this repository's own branches whose head starts with `prefix`, newest first. */
    async syncPulls(prefix) {
      const out = []
      for (let page = 1; page <= 5; page++) {
        const rows = await call('GET', `/pulls?state=all&sort=created&direction=desc&per_page=100&page=${page}`)
        for (const pr of rows) {
          if (pr.head?.repo?.full_name !== repo || !pr.head.ref.startsWith(prefix)) continue
          out.push({
            number: pr.number,
            state: pr.state,
            mergedAt: pr.merged_at,
            mergeCommit: pr.merge_commit_sha,
            head: pr.head.ref,
            body: pr.body ?? '',
            url: pr.html_url,
          })
        }
        if (rows.length < 100) break
      }
      return out
    },
    async openDraft({ title, head, base, body }) {
      const pr = await call('POST', '/pulls', { title, head, base, body, draft: true })
      return { number: pr.number, url: pr.html_url }
    },
    async closeAsSuperseded(number, byUrl) {
      await call('POST', `/issues/${number}/comments`, { body: `Superseded by ${byUrl}.` })
      await call('PATCH', `/pulls/${number}`, { state: 'closed' })
    },
  }
}
