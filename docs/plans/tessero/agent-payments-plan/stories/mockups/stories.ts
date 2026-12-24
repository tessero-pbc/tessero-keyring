// Mockups for agent-payments-plan.md, story by story, as decided (D29, 2026-12-22): every frame not in ../../mockups/
// (01 to 42), in the plan's words, D29's, or the accepted answers'. NN-*.svg here: Keyring frames, drawn with
// scripts/plans/mockup-kit. ../../web/NN-*.svg: the community's website, plain web frames, 1440x900, SVG 1.1
// presentation subset. Regenerate after any change here, in ../../mockups/mockups.ts (the shared helpers) or to the tokens:
//   node --experimental-strip-types docs/plans/tessero/agent-payments-plan/stories/mockups/stories.ts
//   node --experimental-strip-types scripts/plans/mockup-kit/kit.ts sheet docs/plans/tessero/agent-payments-plan/stories/mockups
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CONTENT_W, CONTENT_X, esc, HEADER_BOTTOM, type Mockup, type Screen, wrap, writeMockups } from '../../../../../../scripts/plans/mockup-kit/kit.ts'
import {
  A1L, AD, AGENT, ACCENT, androidPrompt, BACK_ONLY, band, BOTTOM, boxRow, chevron, community, deviceRow, dim, dimSecondary,
  destructive, drawN1, ERROR, factRow, FREEZE, HINT, INTRO, iosPrompt, K6, k5a, lostRow, MUTED, NO_TABS, notice,
  ON_TABS, PW, PX, result, RIGHT, rule, scanner, SOFT, spinner, SYS, T, TAB_ASSUMED, TABBED, testBand, TOP, WARN,
} from '../../mockups/mockups.ts'

const OUT = path.dirname(fileURLToPath(import.meta.url))
/** The frame id of the key change the phone noticed itself (the plan lane's name). */
const N4 = 'N4'
/** Small grey labels between two versions drawn on one screen: annotations, not copy. */
const versionLabel = (s: Screen, text: string, y: number): number => s.text(text, y, { size: 12, bold: true, color: '#8A8A8A', family: SYS })

function drawA3(s: Screen, button: string): void {
  s.header(AD)
  let y = band(s, WARN, TOP - 10)
  y = s.text('Add this phone as an approval device at Riverside FC?', y, { size: 22, bold: true, lineHeight: 27 }) + 10
  y = s.text('An approval device is a phone you choose to say yes to your payments.', y, { size: 16, lineHeight: 21 }) + 8
  s.text("You'll approve payments you start on Riverside FC's website with this phone and Face ID. Nothing is ever paid from this phone.", y, { size: 16, lineHeight: 21 })
  const b = s.primaryButton(button, TABBED - 60)
  s.secondaryButton('Cancel', b + 12)
  s.tabBar(ON_TABS)
}

const M: Mockup[] = [
  // ------------------------------------------------ Flow E and the Payments page
  {
    file: '01-e1-switch-killed.svg', title: T('E1', 'the switch when the release kill is on', '§3.1; D29 answer 1'),
    draw: (s) => {
      s.header('Developer options')
      let y = s.placeholder(TOP, [200, 120]) + 18
      y = s.placeholder(y, [180, 140]) + 22
      s.text('Agent payments (test)', y + 4, { bold: true, color: MUTED, width: CONTENT_W - 60 })
      const x = RIGHT - 44
      s.parts.push(`<rect x="${x}" y="${y + 4}" width="44" height="26" rx="13" fill="${SOFT}" fill-opacity="0.6"/>`, `<ellipse cx="${x + 13}" cy="${y + 17}" rx="10" ry="10" fill="#FFFFFF"/>`)
      s.label('Turned off in this version of the app.', y + 34)
    },
    omits: { tabBar: 'Developer options is pushed from Settings, as E1 (36) draws it.', primary: 'the row is a switch; the screen has no main action.' },
    notes: ['The release kill wins over the setting (§3.1). The row stays, greyed and off, with one line; it is not hidden (D29 answer 1).'],
  },
  {
    file: '02-e1o-turn-off.svg', title: T('E1o', 'turning the switch off while this phone is an approval device', '§9; D29 answer 2'),
    draw: (s) => {
      s.header('Developer options')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Turn off agent payments?', y)
        yy = sh.text('This phone stays an approval device at Riverside FC. To remove it, use Riverside FC\'s website, under "Your approval devices".', yy + 6, { size: 17, lineHeight: 23 }) + 18
        yy = sh.primaryButton('Turn off', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over Developer options.' },
    notes: ['Turning the switch off hides the screens; enrolled approvers stay at the community until removed (§9). This sheet shows only when this phone is an approval device somewhere; otherwise the switch turns off silently (D29 answer 2).'],
  },
  {
    file: '03-e2-my-agent-payments.svg', title: T('E2', 'My Agent with the Payments row', '§6.1 E2; D29 B3'),
    draw: (s) => {
      s.header('Your agent')
      let y = s.placeholder(TOP, [220]) + 16
      y = boxRow(s, 'Requests', 'Nothing waiting', y)
      y = boxRow(s, 'Payments', 'Approval devices · Riverside FC', y, ACCENT)
      y = s.placeholder(y + 6, [250]) + 14
      s.placeholder(y, [200])
      s.tabBar('myAgent')
    },
    omits: { primary: 'a menu of rows, as strip o1 left.' },
    notes: ['The Payments row opens the one Payments page (D29 B3). The outlined row is the change; its second line, naming the communities, is this drawing\'s. The grey bars stand for My Agent\'s other rows.'],
  },
  {
    file: '04-d-payments-page.svg', title: T('D', 'the one Payments page, with Your cards (own card)', '§6.1 D; D29 B3'),
    draw: (s) => {
      s.header('Payments')
      let y = testBand(s, HEADER_BOTTOM)
      y = boxRow(s, AD, 'Riverside FC', y + 4)
      boxRow(s, 'Your cards', 'Everyday card ending 4242 · Active', y)
      s.primaryButton('Add a card', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['D29 B3: one Payments page in My Agent. It holds Approval devices; the own-card app adds Your cards and "Add a card". The test-mode band belongs to own cards (strip o1). Each card has one "Freeze this card" control, the VTA\'s freeze (D29 B4).'],
  },
  // ------------------------------------------------ Flow A
  {
    file: '05-a1-c1-approval-devices.svg', title: T('A1, C1 (K1a, K1b)', 'Approval devices across two communities', '§6.2; D29 answers 14, 15'),
    draw: (s) => {
      s.header(AD)
      let y = s.text(INTRO, TOP - 8, { size: 16, lineHeight: 21 }) + 12
      y = deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true)
      y = deviceRow(s, 'Hill Choir', 'This phone · added by an invitation. Remove it on Hill Choir\'s website.', y, false) + 2
      y = s.text(HINT, y, { size: 14, color: MUTED, lineHeight: 18 }) + 10
      y = s.secondaryButton('Paste a payment link', y) + 10
      s.text('Lost a phone? Remove it on that community\'s website, under "Your approval devices".', y, { size: 14, color: MUTED, lineHeight: 18 })
      s.primaryButton('Use this phone at a community', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['K1a and K1b revised (§6.2). With several communities "Lost a phone?" says "that community\'s website"; a community\'s own screen keeps its name (D29 answer 14). A record an invitation made has no Remove and says why (D29 answer 15).'],
  },
  {
    file: '06-a1-community-payments-section.svg', title: T('A1 (community screen)', 'the Payments section before this phone is added', '§6.2; D29 answer 3'),
    draw: (s) => {
      let y = community(s)
      y = s.primaryButton('Add this phone', y) + 18
      y = s.text(HINT, y, { size: 14, color: MUTED, lineHeight: 18 }) + 8
      y = s.secondaryButton('Paste a payment link', y) + 16
      lostRow(s, y)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: ['§6.2\'s primary entry, after Directory, for a member while the switch is on. Order: "Add this phone" first, the hint right above "Paste a payment link", "Lost a phone?" last (D29 answer 3). The grey bars stand for the sections above.', '"Lost a phone? See all your approval devices." opens this community\'s F1 (Flow F; D29 answer 14).'],
  },
  {
    file: '07-a1n-no-communities.svg', title: T('A1n', 'the member is in no community yet', '§6.1 A1; D29 answer 4'),
    draw: (s) => {
      s.header('Which community?')
      s.body("You're not a member of any community yet. Join one, then add this phone there.", TOP)
      s.primaryButton('Done', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['After "Use this phone at a community", for a member in no community; the button stays on K1b (D29 answer 4). Nothing is sent.'],
  },
  {
    file: '08-a2-which-community.svg', title: T('A2 (K2)', 'Which community?, with real names', '§6.2'),
    draw: (s) => {
      s.header('Which community?')
      let y = TOP - 8
      for (const c of ['Riverside FC', 'Hill Choir']) {
        s.text(c, y + 10, { bold: true, width: CONTENT_W - 40 }); chevron(s, y + 22); rule(s, y + 46); y += 56
      }
      s.secondaryButton('Cancel', TABBED)
      s.tabBar('myAgent')
    },
    omits: { primary: 'K2\'s choice is a row; its only button is Cancel.' },
    notes: ['K2 revised: real community names, not the strip\'s placeholders (§6.2). "Hill Choir" is the set\'s second example community.'],
  },
  {
    file: '09-a3-add-this-phone.svg', title: T('A3 (K3a)', 'the warning first and what an approval device is', '§6.1 A3'),
    draw: (s) => drawA3(s, 'Add this phone'),
    notes: ['K3a revised (§6.1 A3), the plan\'s words in its order. {{biometric}} is Face ID here.'],
  },
  {
    file: '10-a3f-adding-face-id.svg', title: T('A3f (K3b)', 'Adding this phone, with the Face ID prompt', '§6.2'),
    draw: (s) => { drawA3(s, 'Adding this phone…'); iosPrompt(s, 'Approve with Face ID') },
    notes: ['K3b revised: the prompt titled "Approve with {{biometric}}", and "Adding this phone…" on the button behind it (§6.2).'],
  },
  {
    file: '11-a3f-android-two-prompts.svg', title: T('A3f (Android)', 'the first of two prompts when adding', '§6.1 A3f; D29 answer 21'),
    draw: (s) => { drawA3(s, 'Adding this phone…'); androidPrompt(s, 'Approve with your fingerprint', 'Adding this phone · 1 of 2') },
    notes: ['Android asks twice when adding: the seal, then the signature (§6.1 A3f). The same title both times, with "Adding this phone · 1 of 2", then "2 of 2" (D29 answer 21).'],
  },
  notice('12-a0n-no-community.svg', T('A0n', 'from My Agent, before a community is picked', '§6.1 A0n'), AD,
    "This device can't keep an approval key safely, so it can't approve payments. You can approve on another phone of yours: add it in Tessero Keyring there. Or, on a computer, add the VTI browser wallet on your community's website.", ['Done'],
    ['A1 shows A0n before A2, so from My Agent no community is chosen yet: the words say "your community\'s website". From a community\'s screen they name it.']),
  notice('13-a0n-open-settings.svg', T('A0n', 'no screen lock or biometric, with Open Settings', '§6.1 A0n'), AD,
    'To approve payments, this device needs a screen lock and Face ID or a fingerprint set up. Set them up in Settings, then come back.', ['Open Settings', 'Done'],
    ['"Open Settings" opens the phone\'s Settings; on return A1 checks again (§6.1 A0n).']),
  notice('14-a1l-add-again-wait.svg', T('A1l', 'adding again when it is the only approval device', '§6.1 A1l; upstream payments branch'), AD, A1L, ['Add this phone again', 'Done'],
    ['Upstream payments branch: the last approver going starts the 72 hours, and a later phone needs a live one to approve it, so a member with one phone waits (A3c). "Add this phone again" removes the old device first (§3.3). No date (D29 answer 24).'],
    "It's your only approval device at Riverside FC, so adding it again means a 72-hour wait."),
  notice('50-a1u-key-unusable-in-this-version.svg', T('A1u', "this version can't use the phone's approval key", '§6.1 A1u'), AD,
    "Tessero Keyring can't use this phone's approval key for Riverside FC in this version of the app. Nothing was sent. Update the app, then try again.", ['Done'],
    ['Flow A\'s error layout, as A3e. Nothing is sent.']),
  {
    file: '15-a1l-community-section.svg', title: T('A1l (community screen)', 'stopped approving, shown after a read fails', '§6.1 A1l; D29 answers 24, 28'),
    draw: (s) => {
      let y = community(s)
      y = s.errorNotice(A1L, y)
      s.primaryButton('Add this phone again', y + 16)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: ['The phone learns a key ended only when it reads it, so A1l shows after a read fails, with no date (D29 answer 24). Opening A3q\'s waiting row on a phone whose key ended shows this, not A3s (D29 answer 28).'],
  },
  {
    file: '16-a4b-five-devices.svg', title: T('A4b (K4b)', 'five devices already', '§6.1 A4b; D29 answer 10'),
    draw: (s) => {
      s.header(AD)
      s.errorNotice('You have five approval devices at Riverside FC already. Remove one under Approval devices, then add this phone.', TOP - 8)
      const b = s.primaryButton('Approval devices', TABBED - 60)
      s.secondaryButton('Done', b + 12)
      s.tabBar('myAgent')
    },
    notes: ['"Approval devices" opens F1 (D29 answer 10).'],
  },
  notice('17-a3o-phone-offline.svg', T('A3o', 'the phone itself is offline, while adding', 'D29 answer 11'), AD,
    'This phone is offline. Connect it to the internet, then try again. Nothing was added.', ['Try again', 'Done'],
    ['With no connection at all, this shows first and blames neither the agent nor the community; A3e and A3g only when the phone is online and that one failed (D29 answer 11).']),
  // ------------------------------------------------ Flow A: a second phone (upstream payments branch)
  {
    file: '18-a3q-waiting-row.svg', title: T('A3q', 'the old phone: a new phone waits for your approval', 'D29 answer 26; upstream payments branch'),
    draw: (s) => {
      let y = community(s)
      y = boxRow(s, 'A new phone is waiting for your approval', 'Tessero Keyring — Pixel 8 · 14 min left', y, ERROR)
      deviceRow(s, 'This phone', 'added 18 Dec', y + 4, true)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    omits: { primary: 'the row opens the scanner; no main button.' },
    notes: ['Upstream payments branch: the enrollmentHeld notice, read when the app opens, shows this row here and on Approval devices. It opens the scanner (A3q, scanner); a scanned enrolment code opens A3s (D29 answer 26, D29 rule).', 'On a phone whose key ended it opens A1l instead (D29 answer 28). Waking the phone is for upstream.'],
  },
  {
    file: '19-a3q-scan-new-phone.svg', title: T('A3q (scanner)', "the waiting row opens the scanner", 'D29 answer 26; D29 rule'),
    draw: (s) => {
      scanner(s, "Scan the code on your new phone's screen")
      s.tabBar('qrCode')
    },
    omits: { title: 'the scanner has no header here.', primary: 'the camera reads the code; nothing to press.' },
    notes: ['A held enrolment is approved only by scanning the new phone\'s code with a phone that already approves (D29 rule). The scanned code opens A3s.'],
  },
  notice('20-a3w-n-still-not-approved.svg', T('A3w-n', 'a tap that comes back held: still not approved', 'D29 rule; upstream payments branch'), AD,
    'Your other phone hasn\'t approved this phone yet. Approve it there, then tap "I approved it — continue" again.', ['I approved it — continue', 'Cancel'],
    ['Upstream payments branch: the resent finish comes back held while no live approver has said yes. At most five taps; the fifth held answer shows A3w-x (D29 rule).']),
  {
    file: '21-a3w-x-start-again.svg', title: T('A3w-x', 'the fifth held tap, or the 15-minute hold ends: start again', 'D29 rules; upstream payments branch'),
    draw: (s) => {
      s.header(AD)
      let y = versionLabel(s, 'After the fifth tap', TOP - 10) + 4
      y = s.errorNotice("Your other phone still hasn't approved this phone. Nothing was added. Start again when you have both phones with you.", y) + 14
      s.alternatives(y)
      y = versionLabel(s, 'When the 15 minutes run out', y + 8) + 4
      s.errorNotice("This phone's enrolment ran out before another device approved it. Nothing was added.", y)
      const b = s.primaryButton('Start again', TABBED - 60)
      s.secondaryButton('Done', b + 12)
      s.tabBar(ON_TABS)
    },
    notes: ['One frame, two texts (D29 rules): after the fifth tap of "I approved it — continue" comes back held, or when the hold ends (900 s, upstream payments branch), the new phone deletes its key and offers "Start again" (Flow A from A3).', 'The grey labels and the dashed rule mark the two versions; they are not on the screen.'],
  },
  {
    file: '22-a3c-in-payments-section.svg', title: T('A3c (community screen)', 'the 72-hour wait shown in the Payments section', 'D29 answer 29'),
    draw: (s) => {
      let y = community(s)
      y = s.text('You can add a phone again on Fri 25 Dec at 09:40.', y, { bold: true, lineHeight: 24 }) + 6
      y = s.text('Every phone that approved your Riverside FC payments was removed, so a new one waits 72 hours.', y, { size: 15, color: MUTED, lineHeight: 20 }) + 14
      y = dimSecondary(s, 'Add this phone', y) + 16
      lostRow(s, y)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    omits: { primary: 'nothing to do until the wait ends; "Add this phone" is off.' },
    notes: ['No reminder when the 72 hours end, since nothing can wake the phone. The section shows when, with "Add this phone" off until then and back on after (D29 answer 29).', 'The C0 line, "Lost a phone? See all your approval devices.", opens this community\'s F1, as in every community\'s Payments section.'],
  },
  {
    file: '23-a3c-keys-changed.svg', title: T('A3c', 'the 72-hour wait after a key change on the VTA side', 'D29 B10; upstream payments branch'),
    draw: (s) => {
      s.header(AD)
      let y = band(s, WARN, TOP - 10)
      y = s.text('You can add a phone again on Fri 25 Dec at 09:40', y, { size: 22, bold: true, lineHeight: 27 }) + 8
      y = s.text('Every phone that approved your Riverside FC payments was removed on Tue 22 Dec at 09:40, because your keys changed. A new one can be added 72 hours later.', y, { size: 16, lineHeight: 21 }) + 10
      y = factRow(s, 'Card', 'Club card · visa ···· 4242', y)
      s.text("Until then the Club card can't pay for Under-10 coaches: it asks your phone for every payment.", y, { size: 16, bold: true, color: ERROR, lineHeight: 21 })
      s.primaryButton('Done', TABBED)
      s.tabBar(ON_TABS)
    },
    notes: ['D29 B10: a key change made on the VTA side shows this after it; Keyring\'s own key changes warn first (K0). Upstream payments branch: the time is enrollmentCoolingOff\'s retryAfter, the reason removedBy keysChanged; a card set to ask every time cannot pay until then. A shared card shows, so the warning comes first.'],
  },
  // ------------------------------------------------ Notices (upstream payments branch)
  {
    file: '24-n1-last-other-phone.svg', title: T('N1', "a phone was added that you didn't add, and it is the last other phone", 'D29 B8; upstream payments branch'),
    draw: (s) => drawN1(s, 'Removing it leaves no phone that can approve. You can add one again after 72 hours.'),
    omits: { tabBar: 'a notice screen over the app, pushed above the tabs.' },
    notes: ['N1 (04) with one more line, shown when the phone added is the last other phone; removing it then starts the 72 hours (upstream payments branch, A3c).'],
  },
  {
    file: '25-n2-phone-removed.svg', title: T('N2', "a notice: a phone was removed that you didn't remove", 'D29 B8; upstream payments branch'),
    draw: (s) => {
      s.header(AD)
      let y = band(s, "A change you didn't make?", TOP)
      y = s.text('A phone that approved your payments was removed', y, { size: 22, bold: true, lineHeight: 27 }) + 8
      y = factRow(s, 'At', 'Riverside FC', y)
      y = factRow(s, 'Device', 'Tessero Keyring — Pixel 8', y)
      y = factRow(s, 'When', 'Today 09:40', y)
      s.text(`If you didn't remove it, someone else may control your account. ${FREEZE}`, y + 4, { size: 16, lineHeight: 21 })
      const b = s.primaryButton('Open approval devices', BOTTOM - 60)
      s.secondaryButton('I removed it', b + 12)
    },
    omits: { tabBar: 'a notice screen, drawn as N1 is.' },
    notes: ['Upstream payments branch: the notice kind removed. It asks the administrators to freeze the card, as N1 and A3c do (D29 B8); "Remove this phone" is on N1 only. Its two buttons are this drawing\'s.'],
  },
  {
    file: '26-n3-this-phone-removed.svg', title: T('N3', 'this phone was removed, because your keys changed', 'D29 answer 31; upstream payments branch'),
    draw: (s) => {
      let y = community(s)
      y = s.errorNotice('This phone no longer approves your Riverside FC payments. It was removed on Tue 22 Dec at 09:40, because your keys changed.', y)
      y = s.text("Didn't do this? Tell Riverside FC's administrators.", y + 12, { size: 15, color: MUTED, lineHeight: 20 }) + 12
      s.primaryButton('Done', y)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: ['Upstream payments branch: a removed device can still read notices for 30 days, so it can say why; removedBy keysChanged gives this reason (D29 answer 31). No "Add this phone" while the 72 hours run. The other reasons: N3 (other reasons).'],
  },
  {
    file: '27-n3-other-reasons.svg', title: T('N3', 'this phone was removed: by you, or with no reason given', 'D29 answer 31'),
    draw: (s) => {
      let y = community(s)
      y = s.errorNotice('This phone no longer approves your Riverside FC payments. You removed it on Tue 22 Dec at 09:40.', y)
      y = s.text("Didn't do this? Tell Riverside FC's administrators.", y + 10, { size: 15, color: MUTED, lineHeight: 20 }) + 14
      s.alternatives(y)
      y = versionLabel(s, 'No reason given', y + 8) + 4
      y = s.errorNotice('This phone no longer approves your Riverside FC payments. It was removed on Tue 22 Dec at 09:40.', y)
      s.text("Didn't do this? Tell Riverside FC's administrators.", y + 10, { size: 15, color: MUTED, lineHeight: 20 })
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    omits: { primary: 'a notice in the section; its Done is as N3\'s.' },
    notes: ['removedBy member: "You removed it on …" (top). No value: "It was removed on …" (below). keysChanged is N3. Each keeps "Didn\'t do this?" (D29 answer 31). The grey label and the dashed rule mark the two versions.'],
  },
  {
    file: `28-${N4.toLowerCase()}-keys-changed.svg`, title: T(N4, 'the phone noticed a key change itself, with no notice', 'D29, the security pass'),
    draw: (s) => {
      let y = community(s)
      y = s.errorNotice("Your identity's keys changed. Riverside FC removes approval devices when that happens. Check your approval devices below.", y)
      s.primaryButton('Done', y + 16)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    notes: [`Keyring saw the change in the identity's DID document itself, before or without a removed notice; N3 is the notice path. Shown in the Payments section, then Done (the plan lane's ${N4}).`],
  },
  // ------------------------------------------------ Flow B
  {
    file: '29-b0p-allow-paste.svg', title: T('B0p', "iPhone's paste permission", '§3.8'),
    draw: (s) => {
      s.header(AD)
      const y = s.text(INTRO, TOP - 8, { size: 16, lineHeight: 21 }) + 12
      deviceRow(s, 'Riverside FC', 'This phone · added 18 Dec', y, true)
      s.primaryButton('Paste a payment link', TABBED)
      s.tabBar('myAgent')
      dim(s)
      const cx = PX + PW / 2, w = 270, x = cx - w / 2, yy = 300
      s.parts.push(`<rect x="${x}" y="${yy}" width="${w}" height="150" rx="14" fill="#F2F2F2"/>`)
      s.text('"Tessero Keyring" would like to paste from "Safari"', yy + 18, { size: 16, bold: true, x: x + 16, width: w - 32, anchor: 'middle', family: SYS, lineHeight: 21 })
      s.parts.push(`<line x1="${x}" y1="${yy + 106}" x2="${x + w}" y2="${yy + 106}" stroke="#C8C8C8"/><line x1="${cx}" y1="${yy + 106}" x2="${cx}" y2="${yy + 150}" stroke="#C8C8C8"/>`)
      s.text("Don't Allow Paste", yy + 116, { size: 14, x, width: w / 2, anchor: 'middle', family: SYS, color: '#0A64D8' })
      s.text('Allow Paste', yy + 116, { size: 14, bold: true, x: cx, width: w / 2, anchor: 'middle', family: SYS, color: '#0A64D8' })
    },
    notes: ['§3.8: on iPhone the system may ask to allow pasting; refusing leaves B0p with nothing read. The alert is the system\'s, its words iOS\'s own.'],
  },
  notice('30-b0x-e-enrolment-link.svg', T('B0x-e', 'an enrolment link, pasted or from the Requests list', '§3.8; D29 rule, the scan'), '',
    "Tessero Keyring doesn't add a new phone from a link. A new phone is approved only by scanning its code with a phone that already approves your payments.", ['Done'],
    ["Refused before any request; nothing is sent. Scan the new phone's code from Approval devices instead (A3q). B0x's words are about payment links; this is its counterpart for an enrolment link."]),
  {
    file: '31-b2-reading.svg', title: T('B2', 'the scanner, busy reading the payment', '§6.1 B2; D29 answer 6'),
    draw: (s) => {
      scanner(s, 'Checking this payment…', true)
      s.tabBar('qrCode')
    },
    omits: { title: 'the scanner has no header here.', primary: 'waiting: nothing to press.' },
    notes: ['B2 is the scanner, busy, while it reads the request, the card and the group (§3.5). One line, "Checking this payment…"; a pasted link lands on the same words (D29 answer 6).'],
  },
  {
    file: '32-b2-reading-a-pasted-link.svg', title: T('B2', 'busy reading a pasted link', 'D29 answer 6'),
    draw: (s) => {
      s.header(AD)
      spinner(s, CONTENT_X + CONTENT_W / 2, 330)
      s.text('Checking this payment…', 400, { bold: true, anchor: 'middle' })
    },
    omits: { tabBar: NO_TABS, primary: 'waiting: nothing to press.' },
    notes: ['A paste lands on the same busy state as a scan, with the same words, over Approval devices instead of the camera (D29 answer 6).'],
  },
  notice('33-b2-cant-reach-community.svg', T('B2', 'the read cannot reach the community', '§3.5; D29 answer 18'), '',
    "Tessero Keyring couldn't reach Riverside FC. Nothing was approved. Try again.", ['Try again', 'Done'],
    ['B3g\'s words. The failed read may have spent the code: "Try again" reads once more, and if the community says the code is used or gone, K8a\'s words show (D29 answer 18). With no connection at all, B2o.']),
  notice('34-b2o-phone-offline.svg', T('B2o', 'the phone itself is offline', 'D29 answer 11'), '',
    'This phone is offline. Connect it to the internet, then try again. Nothing was approved.', ['Try again', 'Done'],
    ['With no connection at all, this shows first and blames neither the agent nor the community; B3e and B3g only when the phone is online and that one failed (D29 answer 11). Flow A\'s is A3o.']),
  notice('35-b2n-not-set-up.svg', T('B2n (K8b)', 'not an approval device yet, with Done', '§6.2'), '',
    "This phone isn't an approval device at Riverside FC yet. Add it here, or approve on the phone you added.", ['Add this phone', 'Done'],
    ['K8b revised (§6.2). For a later phone, "Add this phone" leads through A3w (upstream payments branch).']),
  notice('36-b2c-card-unreadable.svg', T('B2c', 'the card cannot be read: refused', '§4 rule 5; D29 rule'), '',
    "Tessero Keyring couldn't read this card at Riverside FC. Nothing was approved.", ['Done'],
    ['Rule 5: the device MUST name the card by label and last four (§4). A card that cannot be named is refused with nothing sent (D29 rule).']),
  notice('37-b2g-group-unreadable.svg', T('B2g', 'the group cannot be read: refused, as the card is', '§4 rule 5; D29 rule'), '',
    "Tessero Keyring couldn't read your group at Riverside FC. Nothing was approved.", ['Done'],
    ['A group that cannot be named is refused with nothing sent, as the card is; the "Your group" fallback goes (D29 rule).']),
  {
    file: '38-b3-approve-a-payment.svg', title: T('B3 (K5a)', 'the warning first, the decimals and the time left', '§6.1 B3; D29 rule'),
    draw: (s) => k5a(s),
    omits: { tabBar: NO_TABS, title: BACK_ONLY },
    notes: ['K5a revised: the warning first and in full, the full seller address, "2 min left" from the request\'s expiry (§6.1 B3). If the agent\'s consent interrupts the approval, the same live request resumes, never a new one (D29 rule).'],
  },
  {
    file: '39-b3-under-a-minute.svg', title: T('B3 (K5a)', 'under a minute: Less than a minute left', 'D29 answer 8'),
    draw: (s) => k5a(s, { time: 'Less than a minute left', timeBold: true }),
    omits: { tabBar: NO_TABS, title: BACK_ONLY },
    notes: ['The line counts whole minutes ("2 min left", "1 min left"), then "Less than a minute left"; no seconds. At the request\'s expiry the screen becomes K8a (D29 answer 8).'],
  },
  {
    file: '40-b3-other-currencies.svg', title: T('B3', 'amounts in JPY and KWD', '§4; D29 answer 7'),
    draw: (s) => {
      s.header()
      let y = band(s, WARN, TOP - 10)
      for (const a of ['Up to 40.00 USD', 'Up to 4,000 JPY', 'Up to 12.500 KWD']) {
        y = s.text('Approve a payment', y, { size: 18, bold: true, color: MUTED }) + 2
        y = s.text(a, y, { size: 30, bold: true }) + 14
        s.alternatives(y); y += 16
      }
      s.text('up to forty US dollars · up to four thousand yen · up to twelve and a half Kuwaiti dinars', y, { size: 14, color: MUTED, lineHeight: 18 })
    },
    omits: { tabBar: NO_TABS, title: BACK_ONLY, primary: 'only the amount line is drawn; Approve and Decline are as B3.' },
    notes: ['The decimals are the plan\'s (0, 2, 3, §4). Separators come from the phone\'s locale, the code after the number; an asset code not on the standard list shows exactly as the request gives it; a screen reader says the number and the currency\'s name, the grey line (D29 answer 7).'],
  },
  {
    file: '41-b3-seller-did.svg', title: T('B3', 'a seller that is a DID', '§6.1 B3'),
    draw: (s) => k5a(s, { seller: '<the seller\'s name>', sellerSub: 'sportshop.example' }),
    omits: { tabBar: NO_TABS, title: BACK_ONLY },
    notes: ['The phone shows the seller\'s name for a seller DID (§6.1 B3), with the host-like label under it so the member can still check it; that layout is this drawing\'s. Where the name comes from is for upstream.'],
  },
  {
    file: '42-b3-largest-text.svg', title: T('B3', 'at the largest text size, the warning first', '§6.2; D29 answer 20'),
    draw: (s) => {
      s.header()
      let y = TOP - 10
      const lines = wrap(WARN, CONTENT_W - 28, 22).length + 0.4
      const h = Math.round(lines * 28 + 22)
      s.parts.push(`<rect x="${CONTENT_X}" y="${y}" width="${CONTENT_W}" height="${h}" rx="10" fill="${ERROR}" fill-opacity="0.10" stroke="${ERROR}" stroke-width="1.5"/>`)
      s.text(WARN, y + 11, { size: 22, x: CONTENT_X + 14, width: CONTENT_W - 28, lineHeight: 28, color: ERROR })
      y += h + 16
      y = s.text('Riverside FC asks', y, { size: 20, bold: true, color: MUTED }) + 4
      y = s.text('Approve a payment', y, { size: 28, bold: true }) + 4
      y = s.text('Up to 40.00 USD', y, { size: 38, bold: true }) + 14
      y = s.text('Seller', y, { size: 20, color: MUTED })
      y = s.text('sportshop.example/kit/ball-5', y + 4, { size: 22, bold: true }) + 8
      rule(s, y); y += 10
      factRow(s, 'Card', 'Club card · visa ···· 4242', y, 24)
      s.parts.push(`<rect x="${PX + PW - 7}" y="${HEADER_BOTTOM + 6}" width="4" height="150" rx="2" fill="${MUTED}"/>`)
    },
    omits: { tabBar: NO_TABS, title: BACK_ONLY, primary: 'Approve and Decline are below the fold, after the five details.' },
    notes: ['K5a scrolls at the largest text size: the warning is first and on screen when it opens; Approve and Decline come after the details, reached by scrolling (D29 answer 20). Every frame with a shared card keeps the warning.'],
  },
  {
    file: '43-b3f-approve-face-id.svg', title: T('B3f (K5b)', 'the Face ID prompt titled Approve with Face ID', '§6.2'),
    draw: (s) => k5a(s, { prompt: 'ios' }),
    omits: { tabBar: NO_TABS, title: BACK_ONLY },
    notes: ['K5b revised: the prompt titled "Approve with {{biometric}}" (§6.2) over the revised K5a.'],
  },
  {
    file: '44-b3f-android-fingerprint.svg', title: T('B3f (Android)', "Android's prompt titled Approve with your fingerprint", '§6.2; D29 rule'),
    draw: (s) => k5a(s, { prompt: 'android' }),
    omits: { tabBar: NO_TABS, title: BACK_ONLY },
    notes: ['BiometricPrompt with Keyring\'s title; {{biometric}} is "your fingerprint" (§6.2). Every Member story holds on Android, and the Owner\'s stories too (D29 rule).'],
  },
  {
    file: '45-b3f-no-named-biometric.svg', title: T('B3f (Android)', 'no biometric named: the general words', '§6.2; D29 answer 22'),
    draw: (s) => k5a(s, { prompt: 'android', promptTitle: 'Approve with Face ID or a fingerprint' }),
    omits: { tabBar: NO_TABS, title: BACK_ONLY },
    notes: ['A PIN or passcode never approves, so the title never says "your phone\'s lock": when the phone names no biometric it uses the plan\'s general phrase, "Face ID or a fingerprint". Whether it can approve stays the key store\'s answer (A0n if not) (D29 answer 22).'],
  },
  notice('46-b3n-biometric-unavailable.svg', T('B3n', 'Face ID is not available right now', '§2.2; D29 answer 23'), '',
    "Face ID isn't available right now. Nothing was approved. Try again in a moment.", ['Try again', 'Done'],
    ['The key store\'s notUsable and unavailable show this, with the phone\'s own biometric name; held shows B3a\'s words (D29 answer 23).']),
  {
    file: '47-b3r0-requests-row.svg', title: T('B3r0', "the Requests row for an agent's payment", 'D29 B1; the security pass'),
    draw: (s) => {
      s.header('Requests')
      const y = s.text('Requests for you', TOP, { size: 22, bold: true }) + 14
      boxRow(s, `Your agent ${AGENT} has a payment for you to check`, 'Arrived 1 min ago', y)
      s.tabBar('myAgent')
    },
    omits: { primary: 'the row opens B3s; no main button.' },
    notes: ['D29 B1: an agent\'s payment is approved only from here, over the agent\'s own signed-in connection, never from a notification link. The row names only the agent and when it arrived; the community, amount and seller appear only on B3s.'],
  },
  {
    file: '48-c1m-when-the-phone-is-asked.svg', title: T('C1m', 'a card and group line saying when the phone is asked', 'upstream payments branch'),
    draw: (s) => {
      let y = community(s)
      y = band(s, WARN, y)
      s.text('Club card · visa ···· 4242', y, { bold: true })
      y = s.text('Under-10 coaches · until Mar 1, 2027', y + 26, { size: 14, color: MUTED }) + 8
      y = s.text('Riverside FC asks this phone for payments over 25.00 USD.', y, { size: 16, lineHeight: 21 }) + 10
      rule(s, y)
      s.secondaryButton('Paste a payment link', y + 14)
      s.tabBar('myAgent', { assumed: TAB_ASSUMED })
    },
    omits: { primary: 'a section of the community screen; its main button is A1\'s.' },
    notes: ['Upstream payments branch: memberStepUp (off, always, above an amount) is set on the card and on each group\'s opening; the stricter applies, and "always" reads "for every payment". Shown when payments/community/mine carries it. A shared card shows, so the warning comes first.'],
  },
  result('49-b4-approved.svg', T('B4 (K6)', 'Approved, within 5 minutes', '§6.1 B4; D29 B9'), `${K6} Riverside FC pays if your group still allows it.`, ['Done'],
    ['K6 on every approval (§6.1 B4): "within 5 minutes", and D29 B9\'s sentence, because the phone cannot tell that the member was removed from the group.']),
  result('51-b4m-may-have-gone.svg', T('B4m', 'the answer may have arrived', '§3.6; D29 answer 5'), `${K6} If the website shows a new code, approve that one.`, ['Done'],
    ['A send that may have arrived (mayHaveGone, §3.6). The read spent the code, so the last sentence points at a new code: the website\'s continue either pays or shows one (D29 answer 5).'], { kind: 'query' }),
  result('52-b4w-x-no-answer.svg', T('B4w-x', 'no answer after 5 minutes', '§3.6; D29 rule'), "Riverside FC hasn't said whether it paid. Check its website.", ['Done'],
    ['An unknown state stays B4w until the 5 minutes end (§3.6), then this. The status is read once on return within the 5 minutes, never in the background (D29 rule).'], { kind: 'query' }),
  result('53-b4g-waiting-for-governor.svg', T('B4g', 'the payment waits for an administrator', '§3.6'), "Riverside FC's administrators need to approve this payment. You'll see the result on its website.", ['Done'],
    ['awaitingApproval and held mean an administrator approves the payment, which may take longer than B4w waits; Keyring says so and stops asking.'], { kind: 'wait' }),
  // ------------------------------------------------ Flow C
  {
    file: '54-c2-last-device-warning.svg', title: T('C2 (K1c)', 'removing the only approval device', '§6.1 C2; upstream payments branch'),
    draw: (s) => {
      s.header(AD)
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove this phone at Riverside FC?', y)
        yy = sh.text("It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", yy + 6, { size: 17, lineHeight: 23 }) + 10
        yy = sh.text("It's your only approval device there. A new one can be added 72 hours after it goes.", yy, { size: 16, bold: true, color: ERROR, lineHeight: 22 }) + 18
        yy = destructive(sh, 'Remove', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over K1a that covers the tab bar, as K1c\'s does.', primary: 'the main action is destructive, drawn in the error colour, as K1c\'s is.' },
    notes: ['Upstream payments branch: the last approver going starts the 72-hour wait (A3c). The red line shows for the last device only; the rest is C2\'s (§6.1).'],
  },
  {
    file: '55-c2-removing.svg', title: T('C2 (K1c)', 'Removing…, with Cancel off', '§6.1 C2; D29 answer 13'),
    draw: (s) => {
      s.header(AD)
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove this phone at Riverside FC?', y)
        yy = sh.text("It will stop approving your Riverside FC payments. To approve there again, you'll add this phone as a new device.", yy + 6, { size: 17, lineHeight: 23 }) + 18
        yy = destructive(sh, 'Removing…', yy, true) + 10
        return dimSecondary(sh, 'Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over K1a.', primary: 'the destructive button, dimmed while it works.' },
    notes: ['Flow C\'s waiting state. Cancel is off while removing, since the removal has been sent; the sheet closes on the answer, C3 or C2e (D29 answer 13).'],
  },
  notice('56-c2h-agent-didnt-answer.svg', T('C2h', "removing when the agent doesn't answer", '§6.2'), AD,
    "Your agent didn't answer. Check your connection, then try again. Nothing was removed.", ['Try again', 'Done'],
    ['Removing needs the agent\'s session (§6.2). A3h\'s words, with "Nothing was removed."; A3e\'s and A3a\'s causes read the same way.']),
  // ------------------------------------------------ Flow F
  {
    file: '57-f1-loading.svg', title: T('F1', 'reading the list', '§6.1 F1'),
    draw: (s) => {
      s.header(AD)
      const y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 40
      spinner(s, CONTENT_X + CONTENT_W / 2, y + 22)
      s.text('Reading the list…', y + 62, { size: 14, color: MUTED, anchor: 'middle' })
      s.tabBar(ON_TABS)
    },
    omits: { primary: 'waiting: nothing to press.' },
    notes: ['F1 reads approvers/list through the agent; this is its waiting state.'],
  },
  notice('58-f1-cant-read.svg', T('F1', 'the list cannot be read', '§6.1 F'), AD,
    "Tessero Keyring couldn't reach Riverside FC. Try again.", ['Try again'],
    ['A3g\'s words, without "Nothing was added.", which does not apply to a read.']),
  {
    file: '59-f1-rows.svg', title: T('F1', 'a browser wallet, a device with no label, this phone not one of them', '§6.1 F1; D29 answer 19'),
    draw: (s) => {
      s.header(AD)
      let y = s.text('Phones that approve your Riverside FC payments', TOP, { bold: true, lineHeight: 24 }) + 14
      y = deviceRow(s, 'Tessero Keyring — Pixel 8', 'added 12 Dec · last used 19 Dec', y, true)
      y = deviceRow(s, 'Browser wallet', 'added 10 Dec · never used', y, true)
      y = deviceRow(s, 'Approval device', 'added 2 Dec · never used', y, true) + 8
      y = s.body("This phone doesn't approve here.", y) + 12
      s.primaryButton('Add this phone', y)
      s.tabBar(ON_TABS)
    },
    notes: ['The label as the device sent it, "Approval device" when there is none, and "last used <date>" or "never used" (D29 answer 19). When this phone has no row, F1 says so and offers "Add this phone".'],
  },
  {
    file: '60-g1-empty.svg', title: T('G1', 'nothing approved yet (stretch)', '§6.1 G'),
    draw: (s) => {
      s.header('What I approved')
      s.body("You haven't approved any payments yet.", TOP)
    },
    omits: { tabBar: 'G1 is stretch (appendix) and its place is not in §6.2; not one of K1 to K4.', primary: 'an empty list; nothing to press.' },
    notes: ['G1\'s empty state, in the plan\'s assumed words (§6.1 Flow G).'],
  },
  // ------------------------------------------------ Flow D (own card)
  {
    file: '61-d1-seller-not-verified.svg', title: T('D1', 'a seller whose identity is not verified (own card)', '§3.7; D29 answer 17'),
    draw: (s) => {
      s.header('Requests')
      let y = s.text(`${AGENT} asks to pay`, TOP, { bold: true })
      y = s.text('12.50 USD', y + 6, { size: 32, bold: true }) + 8
      y = s.text('To "Example Books"', y, { size: 17 }) + 8
      const ix = CONTENT_X + 11, iy = y + 12
      s.parts.push(`<path d="M${ix} ${iy - 10} l11 20 h-22 z" fill="${ERROR}" stroke="${ERROR}" stroke-width="1.5" stroke-linejoin="round"/>`,
        `<path d="M${ix} ${iy - 3} v6" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/><circle cx="${ix}" cy="${iy + 7}" r="1.4" fill="#FFFFFF"/>`)
      y = s.text("The seller's identity is NOT verified.", y, { size: 17, bold: true, color: ERROR, x: CONTENT_X + 30, width: CONTENT_W - 30 }) + 8
      y = s.text('With Everyday card ending 4242', y, { size: 17 }) + 8
      y = s.text('Expires in 4 min', y, { size: 16, color: MUTED }) + 10
      s.text('Nothing is paid unless you approve. Approve only if you expected this payment.', y, { size: 17, lineHeight: 23 })
      const b = s.primaryButton('Approve', TABBED - 60)
      s.secondaryButton('Decline', b + 12)
      s.tabBar('myAgent')
    },
    notes: ['§3.7\'s NOT-verified line, with a warning triangle before it so the warning is not colour alone; a screen reader reads the line as written (D29 answer 17). The rest is strip o3\'s.'],
  },
  {
    file: '62-d1e-cant-reach-agent.svg', title: T('D1e', "the answer can't reach the agent (own card)", 'D29 answer 16'),
    draw: (s) => {
      s.header('Requests')
      s.errorNotice("Tessero Keyring couldn't reach your agent. Nothing was approved. Try again.", TOP - 8)
      s.primaryButton('Try again', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['One of Flow D\'s three errors (D29 answer 16), in B3e\'s words. The others: D1x and D1r.'],
  },
  {
    file: '63-d1x-request-expired.svg', title: T('D1x', 'the request expired while open (own card)', 'D29 answer 16'),
    draw: (s) => {
      s.header('Requests')
      s.errorNotice('This request has expired. Nothing was paid. Ask your agent to try again.', TOP - 8)
      s.primaryButton('Done', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['"Expires in 4 min" ran out while D1 was open, or before Approve reached the agent; the own card\'s counterpart of K8a (D29 answer 16).'],
  },
  {
    file: '64-d1r-approval-refused.svg', title: T('D1r', "the agent didn't accept the approval (own card)", 'D29 answer 16'),
    draw: (s) => {
      s.header('Requests')
      s.errorNotice("Your agent didn't accept this approval. Nothing was paid.", TOP - 8)
      s.primaryButton('Done', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['The VTA refused the signed decision. One plain refusal and no retry, since the same proof would be refused again (D29 answer 16).'],
  },
  {
    file: '65-d-budgets-for-agents.svg', title: T('D (o6)', 'Budgets for agents, the list (own card)', 'D29 B6'),
    draw: (s) => {
      s.header('Budgets for agents')
      const y = testBand(s, HEADER_BOTTOM)
      const yy = deviceRow(s, AGENT, 'Up to 20.00 USD a payment · until 31 Dec 2026', y + 4, false)
      chevron(s, yy - 40)
      s.primaryButton('Give a budget', TABBED)
      s.tabBar('myAgent')
    },
    notes: ['D29 B6: any connected agent can be given a budget; none has one by default. The values are strip o6\'s.'],
  },
  notice('67-b2s-signing-unsupported-in-this-version.svg', T('B2s', "this version can't check how the request is signed", '§6.1 B2s'), '',
    "Tessero Keyring can't check how this request is signed in this version of the app. Nothing was approved. Update the app, then get a new code from the website.", ['Done'],
    ['Flow B over the tabs, as B2v. Nothing is approved; after the update the website gives a new code.']),
  result('68-a4c-already-a-device.svg', T('A4c (K4c)', 'this phone is already an approval device there', '§6.1 A4c'), 'This phone is already an approval device at Riverside FC.', ['Done'],
    ['Found from this phone\'s own record before enrol/start, so nothing is asked and nothing is sent (§6.1 A4c, US-10). Drawn like A4, on the tabs.'], { header: AD }),
  notice('69-b2m-not-a-member.svg', T('B2m (K8c)', 'a code from a community this phone is not a member of', '§6.1 B2m'), '',
    "You're not a member of this community in Keyring.", ['Done'],
    ['Nothing is sent (§6.1 B2m, US-8). Flow B over the tabs, as B2b.']),
  result('70-b3d-declined.svg', T('B3d (K7)', 'declined', '§6.1 B3d'), 'Declined. Nothing will be paid.', ['Done'],
    ['After "Decline" on the approval screen; leaving the screen also sends nothing (§6.1 B3d, US-5). Drawn like the B4 result, over the tabs.']),
  result('71-a4-phone-added.svg', T('A4 (K4a)', 'this phone now approves payments there', '§6.1 A4'), 'This phone now approves your Riverside FC payments.', ['Done'],
    ['Records the approver on this phone; the website then lists the device under its label (web 02). Drawn on the tabs, as A4c (68). On upstream\'s payments branch only the first phone adds itself this way; a later phone goes through A3w.'], { header: AD }),
  {
    file: '66-d-remove-card.svg', title: T('D (o6)', 'removing a card names its waiting payments (own card)', 'D29 B7'),
    draw: (s) => {
      s.header('Everyday card')
      s.bottomSheet((sh, y) => {
        let yy = sh.heading('Remove this card?', y)
        yy = sh.text("Your agent can't pay with Everyday card ending 4242 any more. Its budgets end, and this waiting payment is declined:", yy + 6, { size: 17, lineHeight: 23 }) + 10
        yy = sh.text(`${AGENT} · 12.50 USD to Example Books`, yy, { size: 16, bold: true, lineHeight: 21 }) + 18
        yy = destructive(sh, 'Remove', yy) + 10
        return sh.secondaryButton('Cancel', yy)
      })
    },
    omits: { tabBar: 'a sheet over the card page (o6).', primary: 'the main action is destructive, as K1c\'s.' },
    notes: ['D29 B7: removing a card asks first and names the waiting payments; removing declines them and ends the card\'s budgets. The card page\'s other control is "Freeze this card" (D29 B4).'],
  },
]

// ---------------------------------------------------------------- web frames (the community's website)
const WW = 1440, WH = 900, WACC = '#5B4FE0', WINK = '#1F2328', WMUTE = '#6B7280', WLINE = '#E5E7EB'
const wwrap = (s: string, max: number, size: number): string[] => {
  const out: string[] = []; let line = ''
  for (const w of s.split(' ')) { const n = line ? `${line} ${w}` : w; if (line && n.length * size * 0.53 > max) { out.push(line); line = w } else line = n }
  if (line) out.push(line); return out
}
class Web {
  parts: string[] = []
  text(s: string, x: number, y: number, o: { size?: number; bold?: boolean; color?: string; width?: number; mono?: boolean } = {}): number {
    const size = o.size ?? 15, lh = Math.round(size * 1.45), lines = wwrap(s, o.width ?? 1100, size)
    this.parts.push(`<text x="${x}" y="${y + size}" font-size="${size}"${o.bold ? ' font-weight="700"' : ''}${o.mono ? ' font-family="ui-monospace, Menlo, monospace"' : ''} fill="${o.color ?? WINK}">${lines.map((l, i) => `<tspan x="${x}" ${i ? `dy="${lh}"` : ''}>${esc(l)}</tspan>`).join('')}</text>`)
    return y + size + (lines.length - 1) * lh + 8
  }
  button(label: string, x: number, y: number, kind: 'fill' | 'line' = 'fill'): number {
    const w = label.length * 8.2 + 28
    this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="32" rx="6" fill="${kind === 'fill' ? WACC : '#FFFFFF'}" stroke="${WACC}"/>`,
      `<text x="${x + w / 2}" y="${y + 21}" font-size="14" font-weight="600" fill="${kind === 'fill' ? '#FFFFFF' : WACC}" text-anchor="middle">${esc(label)}</text>`)
    return x + w + 12
  }
  box(x: number, y: number, w: number, h: number, stroke = WLINE, fill = '#FFFFFF'): void { this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`) }
  note(lines: string, y = 760): void {
    this.box(900, y, 500, 110, '#C25E00', '#FFF8F1')
    this.text(lines, 916, y + 12, { size: 13, color: '#8A4A00', width: 470 })
  }
}
const page = (title: string, url: string, draw: (w: Web) => void): string => {
  const w = new Web()
  w.parts.push(`<rect width="${WW}" height="${WH}" fill="#FFFFFF"/>`, `<rect width="${WW}" height="44" fill="#F3F4F6"/>`,
    ...[0, 1, 2].map((i) => `<circle cx="${20 + i * 18}" cy="22" r="6" fill="${['#EF4444', '#F59E0B', '#10B981'][i]}"/>`),
    `<rect x="90" y="11" width="700" height="22" rx="11" fill="#FFFFFF" stroke="${WLINE}"/>`, `<text x="104" y="27" font-size="13" fill="${WMUTE}">${esc(url)}</text>`,
    `<line x1="0" y1="96" x2="${WW}" y2="96" stroke="${WLINE}"/>`, `<rect x="120" y="60" width="18" height="18" rx="4" fill="${WACC}"/>`,
    `<text x="146" y="75" font-size="16" font-weight="700" fill="${WINK}">Riverside FC</text>`, `<rect x="256" y="62" width="64" height="16" rx="8" fill="#EEF0FF"/><text x="288" y="74" font-size="10" font-weight="700" fill="${WACC}" text-anchor="middle">MEMBERS</text>`,
    `<text x="1230" y="75" font-size="13" fill="${WMUTE}" font-family="ui-monospace, Menlo, monospace">did:example:member</text>`)
  draw(w)
  return [`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${WH}" viewBox="0 0 ${WW} ${WH}" font-family="Inter, system-ui, sans-serif">`, `  <title>${esc(title)}</title>`,
    `  <desc>Web frame for the agent-payments plan: the community's member website (the VTC's admin-ui), drawn plainly in the style of strip c3. Not a Tessero Keyring screen.</desc>`, ...w.parts.map((p) => `  ${p}`), '</svg>', ''].join('\n')
}
const PORTAL_INTRO = 'The community holds these cards and pays for you, within your group\'s limits. Who answers for what is spent with a shared card is not settled, and a legal review is pending: spend only as your group agreed.'
const DEVICES_INTRO = 'A payment from this page waits for your approval on one of these. They are yours to manage: add one from your wallet app (Payments → Approval devices) or the browser plugin, signed as you; remove one here if you lose it. They approve only your own payments with community cards.'
const head = (w: Web): number => {
  let y = w.text('Portal › Payment cards', 120, 116, { size: 13, color: WMUTE })
  y = w.text('PAYMENT CARDS', 120, y, { size: 11, bold: true, color: WACC })
  y = w.text('Cards your groups may spend', 120, y - 4, { size: 28, bold: true })
  return w.text(PORTAL_INTRO, 120, y, { size: 14, color: WMUTE, width: 1150 }) + 10
}
const WEB: { file: string; svg: string }[] = [
  {
    file: '01-a0-website-refusal.svg',
    svg: page("W01 A0: the website's refusal of a first payment, in the pay form (agent pay §6.1 A0; D29 answer 25)", 'riverside.example/members/#/payments', (w) => {
      let y = head(w)
      y = w.text('• Club card · visa ···· 4242 · for Under-10 coaches · until Mar 1, 2027', 140, y, { size: 15 })
      w.box(140, y, 1100, 118, '#F5C2C7', '#FDF0F1')
      w.text('paying from this page needs your approval on a device of yours, and you have none enrolled at this community: enrol one from your wallet app (Payments → Approval devices), or pay from your own agent', 160, y + 16, { size: 16, color: '#4A0D15', width: 1060, bold: true })
      w.text('upstream\'s words, quoted in plan §6.1 A0', 160, y + 84, { size: 12, color: WMUTE })
      y += 150
      y = w.text('Your approval devices', 120, y, { size: 18, bold: true })
      w.text(DEVICES_INTRO, 120, y, { size: 14, color: WMUTE, width: 1150 })
      w.note('The refusal sits in the pay form, next to the card it is about, where the member tried to pay (D29 answer 25). Its words are upstream\'s, verbatim from §6.1 A0. The website is the community\'s: this goes to it as a suggestion.')
    }),
  },
  {
    file: '02-a4-device-label.svg',
    svg: page('W02 A4: Your approval devices with the Tessero Keyring label (agent pay §3.3, §9)', 'riverside.example/members/#/payments', (w) => {
      let y = head(w)
      y = w.text('Your approval devices', 120, y + 10, { size: 18, bold: true })
      y = w.text(DEVICES_INTRO, 120, y, { size: 14, color: WMUTE, width: 1150 }) + 6
      for (const [name, sub] of [['Tessero Keyring — iPhone 15', 'added Dec 18, 2026 · never used'], ['Tessero Keyring — Pixel 8', 'added Dec 12, 2026 · last used Dec 19, 2026']]) {
        w.text(`• ${name}`, 140, y, { size: 15, bold: true })
        w.text(sub, 400, y + 1, { size: 14, color: WMUTE })
        w.text('Remove', 740, y + 1, { size: 14, color: WACC, bold: true })
        y += 34
      }
      w.note('The label is "Tessero Keyring — {{model}}", never the name the person gave the phone (§3.3, §9); strip c3 shows a device name. "iPhone 15" is an example model. US-2 is accepted when the device shows in this list.')
    }),
  },
  {
    file: '03-b0-copy-link.svg',
    svg: page('W03 B0: a Copy link control beside Open it in your wallet (agent pay §3.8, an upstream ask)', 'riverside.example/members/#/payments', (w) => {
      let y = head(w)
      y = w.text('• Club card · visa ···· 4242 · for Under-10 coaches · until Mar 1, 2027', 140, y, { size: 15 })
      y = w.text('Pay up to 40.00 USD at https://sportshop.example/cones with Club card (visa ···· 4242) for Under-10 coaches', 160, y + 6, { size: 15 })
      y = w.text('Scan this code with your wallet app. It shows you exactly what will be done; approve it there, then come back and continue.', 160, y, { size: 14, color: WMUTE })
      w.box(160, y + 6, 150, 150, WINK, '#FFFFFF')
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 3) % 4 < 2) w.parts.push(`<rect x="${170 + i * 22}" y="${y + 16 + j * 22}" width="18" height="18" fill="${WINK}"/>`)
      y += 172
      w.text('On the phone with your wallet? Open it in your wallet. The code works until 14:05.', 160, y, { size: 15 })
      w.parts.push(`<line x1="${160 + 'On the phone with your wallet? '.length * 7.05}" y1="${y + 19}" x2="${160 + 'On the phone with your wallet? Open it in your wallet'.length * 7.05}" y2="${y + 19}" stroke="${WACC}"/>`)
      w.box(156, y + 34, 132, 40, '#C25E00', '#FFF8F1')
      w.button('Copy link', 164, y + 38, 'line')
      const x = w.button('I approved it — continue', 160, y + 92)
      w.text('Cancel', x, y + 99, { size: 14, color: WMUTE })
      w.note('An upstream ask: a "Copy link" control (outlined) beside "Open it in your wallet", so a member paying on the phone need not press and hold the link (§3.8). Not ours to build; the other words are the website\'s, from strip c3 and §6.1 B0.', 700)
    }),
  },
]

// ---------------------------------------------------------------- write
const WEB_OUT = path.join(OUT, '..', '..', 'web')
fs.mkdirSync(WEB_OUT, { recursive: true })
for (const dir of [OUT, WEB_OUT]) for (const f of fs.readdirSync(dir)) if (/^\d{2}-.*\.svg$/.test(f)) fs.unlinkSync(path.join(dir, f))
const names = new Set<string>()
for (const m of M) {
  if (!m.notes?.length) throw new Error(`${m.file}: no notes`)
  if (names.has(m.file)) throw new Error(`duplicate ${m.file}`)
  names.add(m.file)
}
writeMockups(OUT, M)
for (const w of WEB) {
  if (!/^\d{2}-[a-z0-9-]+\.svg$/.test(w.file)) throw new Error(`bad name ${w.file}`)
  if (/<style|<script|foreignObject|href/.test(w.svg)) throw new Error(`${w.file}: outside the SVG 1.1 presentation subset`)
  fs.writeFileSync(path.join(WEB_OUT, w.file), w.svg)
}
console.log(`${M.length} Keyring frames → ${OUT}; ${WEB.length} web frames → ${WEB_OUT}`)
