import { BrandColors, ITheme, createStyles, GenericFn, Link } from '@bifold/core'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native'
import Icon from 'react-native-vector-icons/MaterialCommunityIcons'

import OnboardingIcon from '../assets/img/onboarding-handshake.svg'
import NetworkIcon from '../assets/img/onboarding-network.svg'
import AccessControlIcon from '../assets/img/onboarding-access-control.svg'

const KEYRING_PROJECT_URL = 'https://www.tessero.network'

const ICON_SIZE = 88
/**
 * The AI agent slide's robot, a little larger in the same circle (Alberto,
 * 10-07). 38 points still clear it from the circle's edge.
 */
const AGENT_ICON_SIZE = 104
const CIRCLE_SIZE = 180
const CIRCLE_COLOR = BrandColors.tint

const slideStyles = StyleSheet.create({
  scrollView: {
    paddingTop: 24,
    paddingBottom: 36,
    paddingHorizontal: 36,
    flexGrow: 1,
    justifyContent: 'center',
  },
  imageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    backgroundColor: CIRCLE_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    marginBottom: 20,
  },
})

const CreatePage = (
  titleKey: string,
  bodyKey: string,
  theme: ITheme['OnboardingTheme'],
  IconComponent: React.FC<any> = OnboardingIcon,
  iconProps?: Record<string, any>,
  extra?: React.ReactNode
) => {
  const { t } = useTranslation()
  const defaultStyle = createStyles(theme)
  const imageDisplayOptions = {
    fill: theme.imageDisplayOptions.fill,
    height: ICON_SIZE,
    width: ICON_SIZE,
    ...iconProps,
  }

  return (
    <ScrollView contentContainerStyle={slideStyles.scrollView}>
      <View style={slideStyles.imageContainer}>
        <View style={slideStyles.iconCircle}>
          <IconComponent {...imageDisplayOptions} />
        </View>
      </View>
      <View style={slideStyles.textContainer}>
        <Text style={[defaultStyle.headerText, { fontSize: 24, textAlign: 'center' }]}>{t(titleKey)}</Text>
        <Text style={[defaultStyle.bodyText, { marginTop: 14, textAlign: 'center' }]}>{t(bodyKey)}</Text>
        {extra}
      </View>
    </ScrollView>
  )
}

const WelcomePage = (theme: ITheme['OnboardingTheme'], iconStrokeProps?: Record<string, any>) => {
  const { t } = useTranslation()
  const onPressProjectLink = () => {
    Linking.openURL(KEYRING_PROJECT_URL)
  }

  return CreatePage(
    'Onboarding.WelcomeHeading',
    'Onboarding.WelcomeParagraph',
    theme,
    OnboardingIcon,
    iconStrokeProps,
    <Link
      style={{ marginTop: 20, alignSelf: 'center' }}
      onPress={onPressProjectLink}
      linkText={t('Onboarding.LearnMoreLink')}
    />
  )
}

/** The AI agent slide's icon: a robot, drawn at the size and colour of the other slides' icons. */
const AgentIcon: React.FC<{ fill?: string; width?: number }> = ({ fill, width = ICON_SIZE }) => (
  <Icon name="robot-outline" size={width} color={fill} />
)

/** The communities and rooms slide's icon: a group of people. */
const CommunitiesIcon: React.FC<{ fill?: string; width?: number }> = ({ fill, width = ICON_SIZE }) => (
  <Icon name="account-group-outline" size={width} color={fill} />
)

/** The polls and badges slide's icon: a ballot going into a box. */
const PollsIcon: React.FC<{ fill?: string; width?: number }> = ({ fill, width = ICON_SIZE }) => (
  <Icon name="vote-outline" size={width} color={fill} />
)

/** The demonstration slide's icon: an "i" in a circle, drawn at the size and colour of the other slides' icons. */
const DemoIcon: React.FC<{ fill?: string; width?: number }> = ({ fill, width = ICON_SIZE }) => (
  <Icon name="information-outline" size={width} color={fill} />
)

const strokeProps = (viewBoxSize: number, fill: string) => ({
  stroke: fill,
  strokeWidth: 0.8 * (viewBoxSize / ICON_SIZE),
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
})

export const pages = (_onTutorialCompleted: GenericFn, theme: ITheme['OnboardingTheme']): Array<Element> => {
  const fill = theme.imageDisplayOptions.fill
  return [
    // First: this is a demonstration, not a production service.
    CreatePage('Onboarding.DemoHeading', 'Onboarding.DemoParagraph', theme, DemoIcon),
    WelcomePage(theme, strokeProps(512, fill)),
    CreatePage(
      'Onboarding.ConnectionsHeading',
      'Onboarding.ConnectionsParagraph',
      theme,
      NetworkIcon,
      strokeProps(536, fill)
    ),
    // After trusted connections, the newer features (Alberto, 12-15): an AI agent the person runs and
    // connects, then communities and rooms, then polls and badges. Credentials are on the welcome slide.
    CreatePage('Onboarding.AgentHeading', 'Onboarding.AgentParagraph', theme, AgentIcon, {
      width: AGENT_ICON_SIZE,
      height: AGENT_ICON_SIZE,
    }),
    CreatePage('Onboarding.CommunitiesHeading', 'Onboarding.CommunitiesParagraph', theme, CommunitiesIcon),
    CreatePage('Onboarding.PollsHeading', 'Onboarding.PollsParagraph', theme, PollsIcon),
    CreatePage(
      'Onboarding.SecurityHeading',
      'Onboarding.SecurityParagraph',
      theme,
      AccessControlIcon,
      strokeProps(64, fill)
    ),
  ]
}
