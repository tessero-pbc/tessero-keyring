// A default build (KEYRING_APPROVER_TEST unset) resolves the lab's door to this stub: no chooser, no Developer row.
// The real door's surface and the stub's must stay the same, or one of the two callers breaks in one kind of build.
import { render } from '@testing-library/react-native'
import React from 'react'
import { Text } from 'react-native'

import * as real from '../../src/approver-key-lab/index'
import * as stub from '../../metro/approverKeyLabStub'

jest.mock('@bifold/core', () => ({
  testIdWithKey: (key: string) => `com.ariesbifold:id/${key}`,
  useTheme: () => ({ TextTheme: { normal: {} } }),
  SafeAreaModal: () => null,
}))
jest.mock('react-native-splash-screen', () => ({ hide: jest.fn() }))
jest.mock('../../src/approver-key-lab/ApproverKeyTest', () => () => null)

describe('approverKeyLabStub (a default build)', () => {
  it('says it is not a test build', () => {
    expect(stub.approverKeyLabBuild).toBe(false)
    expect(real.approverKeyLabBuild).toBe(true)
  })

  it('has the real door’s surface, except the marker only a test build carries', () => {
    const { APPROVER_KEY_LAB_MARKER, ...realSurface } = real
    expect(APPROVER_KEY_LAB_MARKER).toBe('APPROVER_KEY_LAB_BUILD')
    expect(Object.keys(stub).sort()).toEqual(Object.keys(realSurface).sort())
    expect('APPROVER_KEY_LAB_MARKER' in stub).toBe(false)
  })

  it('shows the app at once, with no chooser', () => {
    const { getByText, queryByText, queryByTestId } = render(
      <stub.ApproverKeyLabGate>
        <Text>the app</Text>
      </stub.ApproverKeyLabGate>
    )
    expect(getByText('the app')).toBeTruthy()
    expect(queryByText(/TEST BUILD/)).toBeNull()
    expect(queryByTestId('com.ariesbifold:id/ApproverKeyTestGateOpen')).toBeNull()
  })

  it('renders no Developer row', () => {
    const { toJSON } = render(<stub.ApproverKeyLabDeveloperSection />)
    expect(toJSON()).toBeNull()
  })
})
