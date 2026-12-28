import { BrandColors } from '@bifold/core'
import React from 'react'
import { StyleProp, ViewStyle } from 'react-native'
import LinearGradient from 'react-native-linear-gradient'

interface GradientHeaderBackgroundProps {
  style?: StyleProp<ViewStyle>
}

// Tessero headers are flat ink; the gradient component is kept so callers need not change.
const GRADIENT_COLORS = [BrandColors.ink, BrandColors.ink, BrandColors.ink]
const GRADIENT_LOCATIONS = [0.00962, 0.50962, 1]

const GradientHeaderBackground: React.FC<GradientHeaderBackgroundProps> = ({ style }) => (
  <LinearGradient
    colors={GRADIENT_COLORS}
    locations={GRADIENT_LOCATIONS}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 0 }}
    style={[{ flex: 1 }, style]}
  />
)

export default GradientHeaderBackground
