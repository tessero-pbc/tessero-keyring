// The test build's door: a chooser at launch, the lab behind it, and the app behind "Continue".
import { fireEvent, render } from '@testing-library/react-native'
import React from 'react'
import { Text } from 'react-native'

import { ApproverKeyLabDeveloperSection, ApproverKeyLabGate } from '../../src/approver-key-lab/index'

const mockHide = jest.fn()
jest.mock('react-native-splash-screen', () => ({ __esModule: true, default: { hide: () => mockHide() } }))
jest.mock('@bifold/core', () => ({
  testIdWithKey: (key: string) => `com.ariesbifold:id/${key}`,
  useTheme: () => ({ TextTheme: { normal: {} } }),
  SafeAreaModal: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}))
jest.mock('../../src/approver-key-lab/ApproverKeyTest', () => {
  const { Pressable, Text: T } = jest.requireActual('react-native')
  const mockReact = jest.requireActual('react')
  return {
    __esModule: true,
    default: ({ onClose }: { onClose: () => void }) =>
      mockReact.createElement(
        Pressable,
        { testID: 'lab-close', onPress: onClose },
        mockReact.createElement(T, null, 'the lab screen')
      ),
  }
})

const id = (key: string) => `com.ariesbifold:id/${key}`

describe('ApproverKeyLabGate (a test build)', () => {
  it('asks first, naming the build as a test build', () => {
    const { getByText, queryByText } = render(
      <ApproverKeyLabGate>
        <Text>the app</Text>
      </ApproverKeyLabGate>
    )
    expect(getByText(/TEST BUILD: not shipped/)).toBeTruthy()
    expect(queryByText('the app')).toBeNull()
    expect(mockHide).toHaveBeenCalled()
  })

  it('opens the lab, and closing it asks again', () => {
    const { getByTestId, getByText } = render(
      <ApproverKeyLabGate>
        <Text>the app</Text>
      </ApproverKeyLabGate>
    )
    fireEvent.press(getByTestId(id('ApproverKeyTestGateOpen')))
    expect(getByText('the lab screen')).toBeTruthy()
    fireEvent.press(getByTestId('lab-close'))
    expect(getByTestId(id('ApproverKeyTestGateOpen'))).toBeTruthy()
  })

  it('continues to the app', () => {
    const { getByTestId, getByText } = render(
      <ApproverKeyLabGate>
        <Text>the app</Text>
      </ApproverKeyLabGate>
    )
    fireEvent.press(getByTestId(id('ApproverKeyTestGateApp')))
    expect(getByText('the app')).toBeTruthy()
  })
})

describe('ApproverKeyLabDeveloperSection (a test build)', () => {
  it('is a row that opens the lab in a modal and closes it again', () => {
    const { getByTestId, queryByText, getByText } = render(<ApproverKeyLabDeveloperSection />)
    expect(queryByText('the lab screen')).toBeNull()
    fireEvent.press(getByTestId(id('DeveloperApproverKeyTest')))
    expect(getByText('the lab screen')).toBeTruthy()
    fireEvent.press(getByTestId('lab-close'))
    expect(queryByText('the lab screen')).toBeNull()
  })
})
