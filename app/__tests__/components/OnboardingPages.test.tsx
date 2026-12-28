import { useTheme } from '@bifold/core'
import { fireEvent, render } from '@testing-library/react-native'
import React from 'react'
import { Linking } from 'react-native'

import { pages } from '../../src/components/OnboardingPages'
import { BasicAppContext } from '../../__mocks__/helpers/app'
import enCopy from '../../src/localization/en'
import frCopy from '../../src/localization/fr'
import ptBrCopy from '../../src/localization/pt-br'

/** The slides, rendered one after another, as the onboarding carousel shows them. */
const Slides: React.FC = () => {
  const { OnboardingTheme } = useTheme()
  const slides = pages(() => undefined, OnboardingTheme) as unknown as React.ReactElement[]
  return <>{slides.map((slide, i) => React.cloneElement(slide, { key: i }))}</>
}

describe('the first-run slides', () => {
  // Alberto (10-05): one about agents, as simple as the others, with its icon,
  // after "Create Trusted Connections". Alberto (12-15): that one is now the AI agent, followed by
  // communities and rooms, then polls and badges; the credentials slide folds into the welcome.
  test('the AI agent, communities and polls slides come right after trusted connections', () => {
    const tree = render(
      <BasicAppContext>
        <Slides />
      </BasicAppContext>
    )
    const headings = [
      'Onboarding.DemoHeading',
      'Onboarding.WelcomeHeading',
      'Onboarding.ConnectionsHeading',
      'Onboarding.AgentHeading',
      'Onboarding.CommunitiesHeading',
      'Onboarding.PollsHeading',
      'Onboarding.SecurityHeading',
    ]
    const at = headings.map((h) => tree.getByText(h))
    expect(at).toHaveLength(7)
    expect(tree.getByText('Onboarding.AgentParagraph')).toBeTruthy()
    expect(tree.getByText('Onboarding.CommunitiesParagraph')).toBeTruthy()
    expect(tree.getByText('Onboarding.PollsParagraph')).toBeTruthy()
    // In order, as the carousel shows them (the query returns tree order).
    const order = tree.getAllByText(/^Onboarding\.[A-Za-z]+Heading$/).map((n) => n.props.children)
    expect(order).toEqual(headings)
  })

  test('the demonstration slide is defined in every language and opens the carousel', () => {
    for (const copy of [enCopy, frCopy, ptBrCopy]) {
      expect(copy.Onboarding.DemoHeading).toBeTruthy()
      expect(copy.Onboarding.DemoParagraph).toBeTruthy()
    }
    expect(enCopy.Onboarding.DemoParagraph).toMatch(/^Tessero Keyring is a demonstration/)
    const tree = render(
      <BasicAppContext>
        <Slides />
      </BasicAppContext>
    )
    expect(tree.UNSAFE_getAllByProps({ name: 'information-outline', size: 88 })).toHaveLength(1)
  })

  // Alberto (12-15): the agent slide is about the AI agent the person connects, not the personal
  // agent host (the VTA), which it no longer names. Every new slide has its text in every language.
  test('the agent slide is about an AI agent and never names the VTA, in every language', () => {
    expect(enCopy.Onboarding.AgentHeading).toBe('Your AI Agent')
    expect(enCopy.Onboarding.AgentParagraph).toMatch(/^Connect an AI assistant/)
    expect(frCopy.Onboarding.AgentParagraph).toMatch(/^Connectez un assistant IA/)
    expect(ptBrCopy.Onboarding.AgentParagraph).toMatch(/^Conecte um assistente de IA/)
    for (const copy of [enCopy, frCopy, ptBrCopy]) {
      const o = copy.Onboarding as Record<string, string>
      for (const key of [
        'AgentHeading',
        'AgentParagraph',
        'CommunitiesHeading',
        'CommunitiesParagraph',
        'PollsHeading',
        'PollsParagraph',
      ]) {
        expect(o[key]).toBeTruthy()
        expect(o[key]).not.toMatch(/VTA|Not that kind of agent|agent secret|agente secreto/)
        // Review of #31: access does not end after 4 hours on its own ("Keep it connected"), and whether others
        // see a member's badges is each community's setting, so the tour promises neither.
        expect(o[key]).not.toMatch(/4 h|4 heures|4 horas|only you see|vous seul|só você/i)
      }
      expect(o.CredentialsHeading).toBeUndefined()
    }
  })

  // Alberto (10-07): the agent slide's glyph a little larger, the circle the same. 12-15: a robot now.
  test("the agent slide's glyph is larger than the others, in the same circle", () => {
    const tree = render(
      <BasicAppContext>
        <Slides />
      </BasicAppContext>
    )
    expect(tree.UNSAFE_getAllByProps({ name: 'robot-outline', size: 104 })).toHaveLength(1)
    expect(tree.UNSAFE_getAllByProps({ name: 'account-group-outline', size: 88 })).toHaveLength(1)
    expect(tree.UNSAFE_getAllByProps({ name: 'vote-outline', size: 88 })).toHaveLength(1)
    expect(tree.UNSAFE_getAllByProps({ width: 88, height: 88 }).length).toBeGreaterThan(0)
  })

  // Alberto (10-07): the project's page at the Applied Technology Lab.
  test("the welcome slide's link opens the project's page", () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
    const tree = render(
      <BasicAppContext>
        <Slides />
      </BasicAppContext>
    )
    fireEvent.press(tree.getByText('Onboarding.LearnMoreLink'))
    expect(open).toHaveBeenCalledWith('https://www.tessero.network')
    open.mockRestore()
  })
})
