// Where each frame added on 2026-12-22 is written: [the name its generator gives it, its file here or in ../mockups/].
// The generators are collab-x.ts, collab-y.ts and collab-rd.ts (board and Keyring frames) and ../mockups/collab-earlier.ts
// (the first Keyring frames). wx-05, the More page from 7.31, is web 19 itself, redrawn. A three-digit number sorts after
// 99 (sheet.ts orders by number). 96 is unused: its frame (wy-46, "?" help) gave way to wr-16's "Keys" dialog (105).
import * as RD from './collab-rd.ts'
import * as X from './collab-x.ts'
import * as Y from './collab-y.ts'

/** Board frames: generator name → file in this folder. */
export const WEB_NAMES: [string, string][] = [
  ['wx-01-a0-sign-in-keyring.svg', '21-desktop-a0-sign-in-keyring.svg'],
  ['wx-02-a0k-code.svg', '22-desktop-a0k-code.svg'],
  ['wx-03-a0k-scanned-approved.svg', '23-desktop-a0k-scanned-approved.svg'],
  ['wx-04-a0kx-not-finished.svg', '24-desktop-a0kx-not-finished.svg'],
  ['wx-05-a0s-signed-in-on.svg', '19-phone-more.svg'],
  ['wx-06-gap-a0s-signed-out.svg', '26-desktop-gap-a0s-signed-out.svg'],
  ['wx-07-gap-a0s-offline.svg', '27-phone-gap-a0s-offline.svg'],
  ['wx-08-a1w-offline-phone.svg', '28-a1w-offline-phone.svg'],
  ['wx-09-a1w-desktop-plan.svg', '29-a1w-desktop-plan.svg'],
  ['wx-10-a5-phone-plans.svg', '30-a5-phone-plans.svg'],
  ['wx-11-gap-a5-phone-plan-tree.svg', '31-gap-a5-phone-plan-tree.svg'],
  ['wx-12-a3-graph-steps.svg', '32-desktop-a3-graph-steps.svg'],
  ['wx-13-a3r-restacked.svg', '33-desktop-a3r-restacked.svg'],
  ['wx-14-a3s-graph-changed.svg', '34-desktop-a3s-graph-changed.svg'],
  ['wx-15-a1v-vtc-sealed.svg', '35-desktop-a1v-vtc-sealed.svg'],
  ['wx-16-a2c-refused-change.svg', '36-desktop-a2c-refused-change.svg'],
  ['wx-17-a4-p0-forecast.svg', '37-desktop-a4-p0-forecast.svg'],
  ['wx-18-a2d-not-signed.svg', '38-desktop-a2d-not-signed.svg'],
  ['wx-19-unknown-push-alert.svg', '39-phone-unknown-push-alert.svg'],
  ['wx-20-a2-investigator-pass.svg', '40-desktop-a2-investigator-pass.svg'],
  ['wx-21-a1e-ssh-key-ask.svg', '41-desktop-a1e-ssh-key-ask.svg'],
  ['wx-22-gap-runners-dropped-log.svg', '42-desktop-gap-runners-dropped-log.svg'],
  ['wx-23-gap-second-adapter.svg', '43-desktop-gap-second-adapter.svg'],
  ['wx-24-gap-plans-empty.svg', '44-desktop-gap-plans-empty.svg'],
  ['wx-25-gap-a5-nothing-needs-you.svg', '45-phone-gap-a5-nothing-needs-you.svg'],
  ['wx-26-a1d-demo.svg', '46-desktop-a1d-demo.svg'],
  ['wx-27-gap-runners-empty.svg', '47-desktop-gap-runners-empty.svg'],
  ['wx-28-step-free.svg', '48-desktop-step-free.svg'],
  ['wx-29-get-set-up-sandbox-failed.svg', '49-desktop-get-set-up-sandbox-failed.svg'],
  ['wx-30-runners-sandbox-failed.svg', '50-desktop-runners-sandbox-failed.svg'],
  ['wy-01-b2r-received.svg', '51-phone-b2r-received.svg'],
  ['wy-02-b3-pausing.svg', '52-phone-b3-pausing.svg'],
  ['wy-03-gap-b3-chip-list.svg', '53-phone-gap-b3-chip-list.svg'],
  ['wy-04-gap-b3-paused-by-other.svg', '54-desktop-gap-b3-paused-by-other.svg'],
  ['wy-05-b4u-stopped-undo.svg', '55-phone-b4u-stopped-undo.svg'],
  ['wy-06-b5-reassigned.svg', '56-desktop-b5-reassigned.svg'],
  ['wy-07-gap-b2d-not-allowed.svg', '57-phone-gap-b2d-not-allowed.svg'],
  ['wy-08-b2c-cancelled.svg', '58-phone-b2c-cancelled.svg'],
  ['wy-09-b2x-expired.svg', '59-phone-b2x-expired.svg'],
  ['wy-10-b6-already-paused.svg', '60-desktop-b6-already-paused.svg'],
  ['wy-11-b6-already-done.svg', '61-desktop-b6-already-done.svg'],
  ['wy-12-c1-web-push.svg', '62-phone-c1-web-push.svg'],
  ['wy-13-c3-has-it.svg', '63-phone-c3-has-it.svg'],
  ['wy-14-c3-resolved.svg', '64-phone-c3-resolved.svg'],
  ['wy-15-gap-c3-hand-to.svg', '65-phone-gap-c3-hand-to.svg'],
  ['wy-16-c0-empty.svg', '66-desktop-c0-empty.svg'],
  ['wy-17-gap-c0-count-list.svg', '67-desktop-gap-c0-count-list.svg'],
  ['wy-18-c2w-took-over.svg', '68-desktop-c2w-took-over.svg'],
  ['wy-19-a2h-handed-off.svg', '69-desktop-a2h-handed-off.svg'],
  ['wy-20-c5-escalated-queue.svg', '70-desktop-c5-escalated-queue.svg'],
  ['wy-21-c5-escalated-now.svg', '71-phone-c5-escalated-now.svg'],
  ['wy-22-c6-milestone.svg', '72-desktop-c6-milestone.svg'],
  ['wy-23-c7-snooze-anyway.svg', '73-phone-c7-snooze-anyway.svg'],
  ['wy-24-c7-saved.svg', '74-desktop-c7-saved.svg'],
  ['wy-25-gap-c7-push-blocked.svg', '75-desktop-gap-c7-push-blocked.svg'],
  ['wy-26-c4-empty.svg', '76-desktop-c4-empty.svg'],
  ['wy-27-c4s-end.svg', '77-desktop-c4s-end.svg'],
  ['wy-28-c4b-ticked.svg', '78-desktop-c4b-ticked.svg'],
  ['wy-29-gap-c4b-results.svg', '79-desktop-gap-c4b-results.svg'],
  ['wy-30-gap-c4-retro-draft.svg', '80-desktop-gap-c4-retro-draft.svg'],
  ['wy-31-d3-saved.svg', '81-desktop-d3-saved.svg'],
  ['wy-32-d4-revising.svg', '82-desktop-d4-revising.svg'],
  ['wy-33-d4d-refused.svg', '83-desktop-d4d-refused.svg'],
  ['wy-34-gap-e4-refused.svg', '84-desktop-gap-e4-refused.svg'],
  ['wy-35-e5-board-revoked.svg', '85-desktop-e5-board-revoked.svg'],
  ['wy-36-i3-answered.svg', '86-desktop-i3-answered.svg'],
  ['wy-37-i-empty.svg', '87-desktop-i-empty.svg'],
  ['wy-38-g2-taking-in.svg', '88-desktop-g2-taking-in.svg'],
  ['wy-39-g3-taken-in.svg', '89-desktop-g3-taken-in.svg'],
  ['wy-40-c55-integrity-alerts.svg', '90-desktop-c55-integrity-alerts.svg'],
  ['wy-41-gap-c55-objects.svg', '91-desktop-gap-c55-objects.svg'],
  ['wy-42-gap-b5-no-free-slot.svg', '92-desktop-gap-b5-no-free-slot.svg'],
  ['wy-43-gap-c5r-risk-accepted.svg', '93-desktop-gap-c5r-risk-accepted.svg'],
  ['wy-44-b5-new-agent-continues.svg', '94-desktop-b5-new-agent-continues.svg'],
  ['wy-45-d4-deadline-moved-notice.svg', '95-desktop-d4-deadline-moved-notice.svg'],
  ['wy-47-gap-c55-room.svg', '97-desktop-gap-c55-room.svg'],
  ['wy-48-gap-c55-anchor.svg', '98-desktop-gap-c55-anchor.svg'],
  ['wr-01-p0-plans-forecast.svg', '99-desktop-p0-plans-forecast.svg'],
  ['wr-02-agents-mine-empty.svg', '100-desktop-agents-mine-empty.svg'],
  ['wr-09-fence-alert-resolved.svg', '101-phone-fence-alert-resolved.svg'],
  ['wr-11-runners-at-cap.svg', '102-desktop-runners-at-cap.svg'],
  ['wr-12-handoff-machine-strained.svg', '103-desktop-handoff-machine-strained.svg'],
  ['wr-15-deadline-preview-states.svg', '104-desktop-deadline-preview-states.svg'],
  ['wr-16-review-keys-help.svg', '105-desktop-review-keys-help.svg'],
  ['wr-17-timeline-verdict-handoff-request.svg', '106-desktop-timeline-verdict-handoff-request.svg'],
  ['wr-18-restack-conflict.svg', '107-desktop-restack-conflict.svg'],
  ['wr-19-job-failed.svg', '108-desktop-job-failed.svg'],
  ['wr-20-signed-off-at.svg', '109-desktop-signed-off-at.svg'],
  ['wr-23-step-row-free.svg', '110-desktop-step-row-free.svg'],
  ['wr-26-room-rollback-anchor.svg', '111-desktop-room-rollback-anchor.svg'],
  ['wr-27-a0k-other-ways.svg', '112-desktop-a0k-other-ways.svg'],
  ['wr-28-ask-card-refused.svg', '113-desktop-ask-card-refused.svg'],
  ['wr-29-take-in-refused-branch.svg', '114-desktop-take-in-refused-branch.svg'],
  ['wr-32-stand-in-kept.svg', '115-desktop-stand-in-kept.svg'],
  ['tr-22-crctl-request-key.svg', '116-panel-crctl-request-key.svg'],
  ['tr-30-invite-code-expired.svg', '117-panel-invite-code-expired.svg'],
]

/** Keyring frames from collab-x/y/rd: generator name → file in ../mockups/. */
export const KEYRING_NAMES: [string, string][] = [
  ['kx-01-f0d-ai-agents-switch-off.svg', '18-f0d-ai-agents-switch-off.svg'],
  ['kx-02-f0d-ai-agents-row.svg', '19-f0d-ai-agents-row.svg'],
  ['kx-03-gap-ai-agents-row-connected.svg', '20-gap-ai-agents-row-connected.svg'],
  ['kx-04-f1-agents-list-p1.svg', '21-f1-agents-list-p1.svg'],
  ['kx-05-f1-empty.svg', '22-f1-empty.svg'],
  ['kx-06-f1e-cant-reach.svg', '23-f1e-cant-reach.svg'],
  ['kx-07-gap-f1e-trying-again.svg', '24-gap-f1e-trying-again.svg'],
  ['kx-08-f2-p1-agent5-maintainer.svg', '25-f2-p1-agent5-maintainer.svg'],
  ['kx-09-f2-p1-agent9-paused.svg', '26-f2-p1-agent9-paused.svg'],
  ['kx-10-f2-p1-developer.svg', '27-f2-p1-developer.svg'],
  ['kx-11-j1-received.svg', '28-j1-received.svg'],
  ['kx-12-j1-pausing.svg', '29-j1-pausing.svg'],
  ['kx-13-j3-revoked.svg', '30-j3-revoked.svg'],
  ['kx-14-j4-question-plan-words.svg', '31-j4-question-plan-words.svg'],
  ['kx-15-j4-developer-only-maintainer.svg', '32-j4-developer-only-maintainer.svg'],
  ['kx-16-j4-accepted.svg', '33-j4-accepted.svg'],
  ['kx-17-j5-cancelled.svg', '34-j5-cancelled.svg'],
  ['kx-18-j5-expired.svg', '35-j5-expired.svg'],
  ['kx-19-j5-already-done.svg', '36-j5-already-done.svg'],
  ['kx-20-j5-not-allowed.svg', '37-j5-not-allowed.svg'],
  ['kx-21-gap-board-sign-in-approve.svg', '38-gap-board-sign-in-approve.svg'],
  ['kx-22-gap-j4d-accepted.svg', '39-gap-j4d-accepted.svg'],
  ['kx-23-f1-agents-list-p0.svg', '40-f1-agents-list-p0.svg'],
  ['kx-24-f2-p0-agent5.svg', '41-f2-p0-agent5.svg'],
  ['ky-01-e-agents-list-invite.svg', '42-e-agents-list-invite.svg'],
  ['ky-02-gap-e1-pre-scan.svg', '43-gap-e1-pre-scan.svg'],
  ['ky-03-e1w-waiting.svg', '44-e1w-waiting.svg'],
  ['ky-04-e1w-didnt-arrive.svg', '45-e1w-didnt-arrive.svg'],
  ['ky-05-gap-e2-declined.svg', '46-gap-e2-declined.svg'],
  ['ky-07-e5-revoke-invited.svg', '47-e5-revoke-invited.svg'],
  ['ky-09-gap-c1-locked-push.svg', '48-gap-c1-locked-push.svg'],
  ['ky-10-c1-locked-alert-landing.svg', '49-c1-locked-alert-landing.svg'],
  ['kr-06-f0c-step-up-cancelled.svg', '50-f0c-step-up-cancelled.svg'],
  ['kr-07-f1e-never-reached.svg', '51-f1e-never-reached.svg'],
  ['kr-24-pausing-not-answered.svg', '52-pausing-not-answered.svg'],
]

const named = (names: [string, string][], from: [string, () => string][]): [string, () => string][] => {
  const all = new Map(from)
  return names.map(([src, file]) => {
    const draw = all.get(src)
    if (!draw) throw new Error(`no frame ${src} in collab-*.ts`)
    return [file, draw]
  })
}

/** The board frames, as [file, draw] in web-mockups.ts's SCREENS form. */
export const COLLAB: [string, () => string][] = named(WEB_NAMES, [...X.WEB, ...Y.WEB, ...RD.WEB])

/** The Keyring frames, renamed to their files, for ../mockups/mockups.ts. */
export const COLLAB_KEYRING = (() => {
  const all = new Map([...X.KEYRING, ...Y.KEYRING, ...RD.KEYRING].map((m) => [m.file, m]))
  return KEYRING_NAMES.map(([src, file]) => {
    const m = all.get(src)
    if (!m) throw new Error(`no Keyring frame ${src} in collab-*.ts`)
    return { ...m, file }
  })
})()
