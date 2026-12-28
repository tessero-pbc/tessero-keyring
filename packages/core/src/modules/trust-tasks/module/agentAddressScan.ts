/**
 * "Scan" on Create my agent's address step (228: a maintainer looked for the
 * scanner there and found only Paste): the scanner is opened for an agent's
 * address, and what it reads comes back to that screen instead of being
 * routed as a link — a bare agent address routed as a link starts the
 * "add this phone" link, not the owner's setup.
 *
 * An agent host's page shows the agent's address as a QR, and that is what is
 * taken. One request at a time; the screen that asked cancels it when it goes away.
 *
 * @module trust-tasks/module/agentAddressScan
 */

export type ScannedAgent = { kind: 'address'; vtaDid: string }

const AGENT_ADDRESS = /^did:webvh:[^\s]+:[^\s]+$/

let waiting: ((scanned: ScannedAgent) => void) | undefined

export const agentAddressScan = {
  /** The next agent address the scanner reads goes to `deliver`. */
  request(deliver: (scanned: ScannedAgent) => void): void {
    waiting = deliver
  },
  cancel(): void {
    waiting = undefined
  },
  pending(): boolean {
    return waiting !== undefined
  },
  /**
   * For the scanner: undefined when nobody is waiting (scan as usual);
   * `taken: true` when it went to the screen that asked; `taken: false` with
   * why, when it is neither (say so, keep scanning).
   *
   * `close` closes the scanner, and is called BEFORE the result is handed
   * over: the screen that asked may navigate on from it (a host's QR opens the
   * confirm screen), and it must do so with the scanner already gone. Handing
   * over first and closing after navigated twice — the hand-over's navigate
   * removed the scanner, and the scanner's own goBack then went to the tab
   * navigator, whose "back" is its first tab: Contacts, with no message (229).
   * The scanner must not go back again after a taken claim.
   */
  claim(value: string, close?: () => void): { taken: true } | { taken: false; why: 'notAnAgent' } | undefined {
    if (!waiting) return undefined
    const text = value.trim()
    let scanned: ScannedAgent | undefined
    if (AGENT_ADDRESS.test(text)) {
      scanned = { kind: 'address', vtaDid: text }
    }
    if (!scanned) return { taken: false, why: 'notAnAgent' }
    const deliver = waiting
    waiting = undefined
    close?.()
    deliver(scanned)
    return { taken: true }
  },
}
