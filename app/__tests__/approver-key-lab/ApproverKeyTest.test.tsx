// The lab screen: its banner, its test IDs, and the hold fix. The lab has no agent session, and holds fail closed until
// the links were read and the agent let this phone in, so it says both once at mount, or every signature is refused as
// `held` (the device test of 2026-12-19 found exactly that).
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import React from 'react'

import ApproverKeyTest from '../../src/approver-key-lab/ApproverKeyTest'

const mockRefreshHolds = jest.fn().mockResolvedValue(undefined)
const mockNoteAccepted = jest.fn()
const mockAcceptTicket = jest.fn((vtaDid: string) => ({ ticket: vtaDid }))
const mockAvailable = jest.fn().mockResolvedValue(true)
const mockCapability = jest.fn().mockResolvedValue('ready')
const mockEnrolledAt = jest.fn()
const mockToEnrol = jest.fn()

jest.mock('@bifold/core', () => {
  class ApproverKeyError extends Error {
    reason: string
    constructor(reason: string) {
      super(reason)
      this.reason = reason
    }
  }
  return {
    ApproverKeyError,
    ApproverKeys: class {
      enrolledAt = (...a: unknown[]) => mockEnrolledAt(...a)
      toEnrol = (...a: unknown[]) => mockToEnrol(...a)
      markSent = jest.fn()
      markEnrolled = jest.fn()
      removeAll = jest.fn()
      signer = jest.fn()
    },
    androidFailure: () => 'lost',
    approverKeysAvailable: () => mockAvailable(),
    refreshHolds: (...a: unknown[]) => mockRefreshHolds(...a),
    noteAccepted: (...a: unknown[]) => mockNoteAccepted(...a),
    acceptTicket: (...a: [string]) => mockAcceptTicket(...a),
    testIdWithKey: (key: string) => `com.ariesbifold:id/${key}`,
  }
})
jest.mock('@bifold/react-native-attestation', () => ({
  approverKeyCapability: () => mockCapability(),
  deleteApproverKey: jest.fn(),
  openApproverKey: jest.fn(),
}))
jest.mock('react-native-keychain', () => ({ getSupportedBiometryType: jest.fn().mockResolvedValue(null) }))
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}))

const id = (key: string) => `com.ariesbifold:id/${key}`

describe('ApproverKeyTest (the lab screen)', () => {
  beforeEach(() => jest.clearAllMocks())

  it('says in its banner that it is a test build, not shipped', () => {
    const { getByText } = render(<ApproverKeyTest onClose={() => undefined} />)
    expect(getByText('TEST BUILD: not shipped. Approver key lab screen.')).toBeTruthy()
  })

  it('lets itself in at mount: reads the holds, then notes the agent accepted this phone', () => {
    render(<ApproverKeyTest onClose={() => undefined} />)
    expect(mockRefreshHolds).toHaveBeenCalledTimes(1)
    const [readLinks] = mockRefreshHolds.mock.calls[0]
    return expect(readLinks())
      .resolves.toEqual([{ vtaDid: 'did:example:approver-key-test-vta' }])
      .then(() => {
        expect(mockAcceptTicket).toHaveBeenCalledWith('did:example:approver-key-test-vta')
        expect(mockNoteAccepted).toHaveBeenCalledWith({ ticket: 'did:example:approver-key-test-vta' })
      })
  })

  it('has a test ID on every control and on the records and the log', () => {
    const { getByTestId } = render(<ApproverKeyTest onClose={() => undefined} />)
    for (const key of [
      'ApproverKeyTestRecords',
      'ApproverKeyTestDid',
      'ApproverKeyTestCapability',
      'ApproverKeyTestEnrol',
      'ApproverKeyTestSign',
      'ApproverKeyTestSignTwice',
      'ApproverKeyTestStillUsable',
      'ApproverKeyTestDelete',
      'ApproverKeyTestClearLog',
      'ApproverKeyTestClose',
      'ApproverKeyTestLog',
    ]) {
      expect(getByTestId(id(key))).toBeTruthy()
    }
  })

  it('writes the capability result into the log (jest runs as iOS, so it reads the biometry type)', async () => {
    const { getByTestId } = render(<ApproverKeyTest onClose={() => undefined} />)
    fireEvent.press(getByTestId(id('ApproverKeyTestCapability')))
    await waitFor(() =>
      expect(getByTestId(id('ApproverKeyTestLog')).props.children).toMatch(
        /Capability: approverKeysAvailable\(\) = true/,
      ),
    )
    expect(getByTestId(id('ApproverKeyTestLog')).props.children).toMatch(/getSupportedBiometryType\(\) = null/)
  })

  it('closes', () => {
    const onClose = jest.fn()
    const { getByTestId } = render(<ApproverKeyTest onClose={onClose} />)
    fireEvent.press(getByTestId(id('ApproverKeyTestClose')))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
