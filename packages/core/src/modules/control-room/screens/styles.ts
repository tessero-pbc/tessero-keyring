import { StyleSheet } from 'react-native'

import { BrandColors, BrandFonts } from '../../../brand-tokens'

export const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { padding: 20, gap: 12 },
  fill: { flexGrow: 1 },
  foot: { marginTop: 'auto', flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  footAction: { flexGrow: 1 },
  text: { fontFamily: BrandFonts.regular, fontSize: 16, lineHeight: 22, color: BrandColors.text },
  muted: { fontFamily: BrandFonts.regular, fontSize: 15, lineHeight: 20, color: BrandColors.textMuted },
  heading: { fontFamily: BrandFonts.semiBold, fontSize: 20, lineHeight: 28, color: BrandColors.text },
  label: { fontFamily: BrandFonts.semiBold, fontSize: 14, color: BrandColors.textMuted },
  camera: { height: 320, borderRadius: 14, overflow: 'hidden' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  question: { gap: 10 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { flex: 1, fontFamily: BrandFonts.semiBold, fontSize: 17, color: BrandColors.text },
  word: { fontFamily: BrandFonts.semiBold, fontSize: 15, color: BrandColors.text },
  revoked: { fontFamily: BrandFonts.semiBold, fontSize: 15, color: '#B3261E' },
  chosen: { borderWidth: 2, borderColor: BrandColors.primary },
  banner: { backgroundColor: '#FDF0D5', borderRadius: 14, padding: 14, gap: 8 },
  bannerAction: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
})
