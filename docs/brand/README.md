# Tessero brand guide (Tessero Keyring)

This is the brand, colour and style guide for the Tessero Keyring app. It replaces the Keyring purple palette that
used to live only as comments in `app/src/keyring-theme/theme.ts`; there was no earlier written guide in this
repository.

The brand comes from the Tessero website (palette, logo files, typefaces and tone). The light app palette, the darker
text shades and the status colours are derived from it for the app; they are marked "derived" below.

- Palette: "Ink and cream". The ground is cream; the header, tab bar and primary buttons are ink. Orange is a small accent
  only.
- App icon: the website favicon, a cream mark on an ink square.
- Type: IBM Plex Sans for the interface; Newsreader for large titles only.
- Light theme only. A dark theme is planned for later (see "Not done yet").

## Contents

1. [Colours](#1-colours)
2. [Contrast](#2-contrast)
3. [Typography](#3-typography)
4. [Logo, mark and icons](#4-logo-mark-and-icons)
5. [Shape, space and motion](#5-shape-space-and-motion)
6. [Voice and wording](#6-voice-and-wording)
7. [Where the brand lives in code](#7-where-the-brand-lives-in-code)
8. [Changing the brand](#8-changing-the-brand)
9. [Assumptions and not done yet](#9-assumptions-and-not-done-yet)

## 1. Colours

All values are in `packages/core/src/brand-tokens.ts`. Code uses the token, never the hex.

### 1.1 Brand colours (from the website)

| Token (`BrandColors.`) | Hex       | Use                                                                                               | Never                                                                                        |
| ---------------------- | --------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `ink`                  | `#1E1A16` | Header, tab bar, primary buttons, my chat bubble, body text on light grounds, the app icon ground |                                                                                              |
| `cream`                | `#FAF7F2` | Ground of most screens; text and the mark on ink                                                  |                                                                                              |
| `soft`                 | `#E2DBCE` | Hairlines and dividers on cream; body text on ink                                                 | as text on cream (1.29:1)                                                                    |
| `muted`                | `#B4A897` | Inactive tab labels and secondary text on ink                                                     | as text on cream or white (2.19:1)                                                           |
| `orange`               | `#E07B4C` | The single accent: the rule under the lockup, a highlight mark                                    | as text or an icon on a light ground (2.77:1 on cream); under light text (2.95:1 with white) |
| `seam`                 | `#3A332C` | The seam between the mark's tiles; tertiary fills, quiet borders on light grounds                 |                                                                                              |

### 1.2 Derived shades (for the light app)

They keep the hue of the brand colour and are darkened until they first pass 4.5:1 on cream.

| Token                          | Hex       | Use                                                                                   | Note                     |
| ------------------------------ | --------- | ------------------------------------------------------------------------------------- | ------------------------ |
| `orangeText` (role `link`)     | `#B4542A` | Links, inline actions, focus rings, the focused PIN cell                              | Orange's text form       |
| `mutedText` (role `textMuted`) | `#75695B` | Secondary text and captions on cream or white                                         | Not on `tint` (4.39:1)   |
| `tint`                         | `#EFE8DC` | Behind ink text: info banners, the other person's chat bubble, avatars, selected rows | Ink text only            |
| `darkSurface`                  | `#2B2621` | Raised surface on ink                                                                 | For the later dark theme |

### 1.3 Status colours

The website has none. The app keeps its error red and darkens green for text.

| Token               | Hex       | Use                                                                             |
| ------------------- | --------- | ------------------------------------------------------------------------------- |
| `error`             | `#D21E30` | Errors, as text and icons                                                       |
| `successIcon`       | `#2E8540` | Success as an icon or a fill (fails as text: 4.32:1)                            |
| `successText`       | `#2A7A3B` | Success as text                                                                 |
| (kept from Keyring) | `#EFB243` | Warning border and tint. Orange is not a status colour, so warnings stay amber. |

### 1.4 Roles

Prefer a role to a raw brand colour: `background` (cream), `surface` (white cards and settings groups on cream),
`text` (ink), `textMuted`, `link`, `primary` (ink), `onPrimary` (cream), `line` (soft).

### 1.5 Colour tokens in the app theme

The Bifold theme palette (`IColorPalette`) is set in `app/src/tessero-theme/theme.ts`, `TesseroColorPalette`. The main
mappings:

| Palette token                                                                      | Tessero                 |
| ---------------------------------------------------------------------------------- | ----------------------- |
| `brand.primary`, `secondary`, `modalPrimary`, `tertiaryBackground`, `icon`, `text` | ink                     |
| `brand.primaryDisabled`, `secondaryDisabled`                                       | ink at 35%              |
| `brand.tertiary`, `modalTertiary`                                                  | seam                    |
| `brand.primaryLight`, `notification.info`                                          | tint                    |
| `brand.primaryBackground`, `secondaryBackground`, `grayscale.veryLightGrey`        | cream                   |
| `brand.link`, `credentialLink`, `semantic.focus`                                   | orangeText `#B4542A`    |
| `brand.highlight`                                                                  | orange                  |
| `brand.buttonText`, `headerText`, `headerIcon`                                     | cream                   |
| `brand.tabBarInactive`                                                             | muted                   |
| `grayscale.black`, `darkGrey`                                                      | ink                     |
| `grayscale.mediumGrey`                                                             | mutedText               |
| `grayscale.lightGrey`, `notification.infoBorder`                                   | soft                    |
| `GradientTheme.headerGradient`                                                     | flat ink (no gradients) |

## 2. Contrast

WCAG 2.x. AA needs 4.5:1 for body text, and 3:1 for large text (24 px, or 19 px bold) and for UI parts such as borders
and focus rings. The test `app/__tests__/theme/tessero-theme.test.ts` checks these pairs and fails if a token change
breaks one.

| Pair                            | Ratio       | Result                                            |
| ------------------------------- | ----------- | ------------------------------------------------- |
| Ink on cream (and cream on ink) | 16.18       | pass                                              |
| Ink on white                    | 17.29       | pass                                              |
| Ink on tint                     | 14.2        | pass                                              |
| Soft on ink                     | 12.56       | pass                                              |
| Muted on ink                    | 7.40        | pass                                              |
| Orange on ink                   | 5.85        | pass                                              |
| orangeText on cream / white     | 4.63 / 4.95 | pass                                              |
| mutedText on cream / white      | 5.00 / 5.35 | pass                                              |
| mutedText on tint               | 4.39        | **fail**: keep tint behind ink text only          |
| Error on cream                  | 4.95        | pass                                              |
| successText on cream            | 4.98        | pass                                              |
| successIcon on cream            | 4.32        | icon only (passes 3:1)                            |
| Orange on cream / white         | 2.77 / 2.95 | **fail**: never text or an icon on a light ground |
| White or cream on orange        | 2.95 / 2.77 | **fail**: never light text on orange              |
| Muted on cream / white          | 2.19 / 2.30 | **fail**                                          |
| Soft on cream                   | 1.29        | decorative dividers only                          |

## 3. Typography

The website loads IBM Plex Sans (400, 500, 600), Newsreader (400) and IBM Plex Mono (400, 500). The app bundles the
first two.

| Token (`BrandFonts.`) | Font name (PostScript = file name) | Weight | Use                                                                                                                    |
| --------------------- | ---------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------- |
| `regular`             | `IBMPlexSans`                      | 400    | Body text, captions, inputs                                                                                            |
| `medium`              | `IBMPlexSans-Medm`                 | 500    | Labels                                                                                                                 |
| `semiBold`            | `IBMPlexSans-SmBld`                | 600    | Titles, buttons, emphasis. The brand has no 700: old "bold" styles map here.                                           |
| `display`             | `Newsreader16pt-Regular`           | 400    | Large titles only, 24 px and up: `headingOne`, `headingTwo`, `modalHeadingOne`, the home welcome and onboarding titles |

Rules:

- Each weight is its own font name. **Never set `fontWeight` together with a brand font**: Android ignores the weight for
  a custom family and iOS may pick a different face. The theme strips `fontWeight` from every text style it moves to
  Plex.
- Newsreader is a text serif with optical sizes. The static 16 pt cut is used (the closest official cut to the 24-36 px
  titles); keep it at 24 px or more and at weight 400. Never use it for body text or buttons.
- Sentence case everywhere. The website's only tracked capitals are the footer "© 2026 TESSERO" in Plex Mono at
  0.25em tracking; the app has no use for that yet.
- Large titles on the website use a slight negative tracking (-0.02em). The app does not set tracking.

Files and licences:

- `app/src/assets/fonts/` holds the TTFs; React Native's asset linking copies them to
  `app/android/app/src/main/assets/fonts/` and registers them in the iOS project (`UIAppFonts` in
  `app/ios/AriesBifold/Info.plist`, `project.pbxproj`, and both `link-assets-manifest.json` files).
- Both families are under the SIL Open Font License 1.1, unmodified: `app/src/assets/fonts/LICENSE-IBMPlexSans.txt`
  (Reserved Font Name "Plex") and `app/src/assets/fonts/LICENSE-Newsreader.txt`.
- Sources: IBM Plex Sans from `IBM/plex` at `ba3013d7` (`packages/plex-sans/fonts/complete/ttf`); Newsreader from
  `productiontype/Newsreader` at `cfcb4f7a` (`fonts/static/ttf`). The files are renamed to their PostScript names
  only; their contents are not changed. Don't subset or edit them: under the OFL a modified Plex font may not be called
  "Plex".
- Older fonts (Source Sans 3, GT-America, BCSans) are still in the repository but no brand code uses them.

## 4. Logo, mark and icons

Master files are in [`docs/brand/assets/`](assets/). The SVGs are copied unchanged from the website.

| File                                                                               | What it is                                                                                                        | Use                                                                                                        |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `tessero-mark.svg` / `tessero-mark-light.svg`                                      | The mark: two tiles meeting at a seam, ink / cream                                                                | Small spaces; the light version on ink                                                                     |
| `tessero-logo-with-name.svg` / `-light.svg`                                        | The lockup: the mark over the wordmark "Tessero", 256x234                                                         | Splash, loading, settings footer                                                                           |
| `favicon.svg`                                                                      | Cream mark on an ink square (mark at 68.5% of the side)                                                           | The app icon                                                                                               |
| `tessero-logo-with-name{,-light}-{512,1024}.png`, `tessero-mark{,-light}-1024.png` | PNG exports                                                                                                       | Where SVG is not accepted                                                                                  |
| `app-icon-1024.png`                                                                | iOS and store icon (I1)                                                                                           |                                                                                                            |
| `android-adaptive-{foreground,background,monochrome}-432.png`                      | Adaptive icon layers; the mark is about 43% of the canvas, inside the safe zone                                   |                                                                                                            |
| `notification-glyph-192.png`                                                       | White mark on transparent                                                                                         | Android notification icon master                                                                           |
| `play-store-icon-512.png`, `play-feature-graphic-1024x500.png`                     | Google Play listing                                                                                               |                                                                                                            |
| `witness-page-banner.png`                                                          | Cream mark and "Tessero Keyring" on transparent, 3473x474                                                         | The witness server's `/logo.png` (`packages/witness-server/assets/tessero-keyring-logo.png`), shown on ink |
| `og-image-invite.png`, `og-image-witness-connect.png`                              | Link previews for the hosted invitation and witness-connect pages (3473x474, the size of the images they replace) | Copy into the hosting repo                                                                                 |

Rules:

- "light" in a file name means the light-coloured logo, for dark grounds; it does not mean the light theme.
- Ink logo on cream or white; cream logo on ink. No other colours, no orange logo, no gradients, shadows or outlines.
- Clear space: a quarter of the mark's width on every side. Minimum size: the mark 16 px, the lockup 96 px wide. (**Assumption**, see section 9.)
- Don't redraw or re-set the wordmark: it is outlined paths and its typeface is not named.
- The sub-name "Keyring", where shown next to the lockup, is set in IBM Plex Sans 500 in the lockup's colour, centred
  below the wordmark with clear space between, never inside the lockup or re-set as part of the wordmark (as on the Play
  feature graphic). **Assumption:** the store art names the app "Tessero Keyring" this way; fallback: the lockup alone.
- Orange may appear as a short rule (64x5 at 1x) under the lockup, as on the website's footer.

In the app:

| Where                                                | File                                                                                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Theme logo (`Assets.svg.logo`, settings footer)      | `app/src/assets/img/tessero-logo-with-name.svg`                                                                                            |
| `Assets.img.logoPrimary` / `logoSecondary` (loading) | `app/src/assets/img/tessero-logo.png` / `tessero-logo-light.png` (with @2x and @3x)                                                        |
| Splash screen                                        | `app/src/assets/img/tessero-logo-with-name-light.svg` on ink, "Keyring" below                                                              |
| iOS app icon                                         | `app/ios/Media.xcassets/AppIcon.appiconset/tessero_icon{,_dark,_tinted}_1024.png`                                                          |
| iOS launch screen                                    | `app/ios/AriesBifold/LaunchScreen.storyboard` (ink) with `Media.xcassets/LaunchLogo.imageset`                                              |
| Android launcher icons                               | `app/android/app/src/main/res/mipmap-*/ic_launcher*.webp`, `drawable/ic_launcher_*.png`, background colour `@color/ic_launcher_background` |
| Android notification icon                            | `app/android/app/src/main/res/drawable-*/ic_notification.png`                                                                              |
| Android launch screen                                | `res/layout/launch_screen.xml` (ink) with the vector `res/drawable/launch_logo.xml`                                                        |
| Android colours                                      | `res/values/colors.xml`: `primary`, `ink`, `cream`, `ic_launcher_background`                                                               |

## 5. Shape, space and motion

From the website:

- Generous space. No shadows for decoration, no gradients.
- Focus is shown with a clear 2-3 px outline (the app uses `orangeText` on light grounds).
- The one motif is the mosaic of tiles that the mark is cut from. The app does not use it yet; don't use it below 48 px.

The app keeps the Keyring theme's spacing, radii and component shapes; only colour and type change.

## 6. Voice and wording

The website shows very little copy, so this section stays small:

- Short and declarative. The site's whole home page says "Trusted"; the about page says "Tessero builds the trust layer
  where machine trust terminates in human trust."
- Plain statements of what happens, in the first person plural for the company ("We do not sell your data.").
- The company name is "Tessero", written in sentence case; the app is "Tessero Keyring".

## 7. Where the brand lives in code

| What                                                  | Where                                                                                                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Colour and font tokens                                | `packages/core/src/brand-tokens.ts` (exported from `@bifold/core` as `BrandColors`, `BrandFonts`, `BrandPalette`, `BrandDerived`, `BrandStatus`) |
| The app theme                                         | `app/src/tessero-theme/theme.ts`, selected in `app/src/theme.ts`                                                                                 |
| Theme tests (no Keyring colour left, fonts, contrast) | `app/__tests__/theme/tessero-theme.test.ts`                                                                                                      |
| Fonts                                                 | `app/src/assets/fonts/` (+ native registration, section 3)                                                                                       |
| Logos used by the app                                 | `app/src/assets/img/tessero-*`                                                                                                                   |
| Brand masters and store art                           | `docs/brand/assets/`                                                                                                                             |
| Native colours, icons and launch screens              | section 4, "In the app"                                                                                                                          |
| Server-rendered witness invitation page               | `packages/witness-server/src/page-invitation.ts` (hex values written inline; it cannot import the app tokens)                                    |

How the theme is built: `TesseroTheme` starts from the built Keyring theme, so its layout and sizes still follow that
theme. It swaps every Keyring colour for its Tessero role (`KEYRING_TO_TESSERO`), moves every text style to the Plex
face for its weight (`fontFor`), and then applies `TesseroOverrides` (palette, display titles, header, tab bar,
onboarding, chat, logos).

Components that cannot reach the theme (styles created at module level, mostly in `packages/core/src/modules/*`)
import `BrandColors` and `BrandFonts` instead of writing a hex value or a font name.

## 8. Changing the brand

- Change a colour or font in `brand-tokens.ts`. Run `cd app && yarn jest __tests__/theme` to recheck the contrast
  table, then update the tables in this file.
- Don't add brand hex literals or font names anywhere else. To find any that slip in:
  `git grep -nE "#(622C62|A349A4|4D7A8B)|SourceSans3-" -- '*.ts' '*.tsx' ':!*.snap'`.
- New raster icons: regenerate them from the masters in `docs/brand/assets/` at the sizes the existing files have.
- Fonts and icons are native: they need a new binary, not an over-the-air update.

## 9. Assumptions and not done yet

**Assumptions** (each can be corrected without other changes):

- **Assumption:** clear space and minimum sizes (section 4) are set here; the website states none. Fallback: whatever
  the website's owner specifies.
- **Assumption:** the 16 pt optical cut of Newsreader for titles. Fallback: the 72 pt cut from the same release.
- **Assumption:** warnings keep Keyring's amber, because orange must not read as a status colour. Fallback: orange as a
  border only, never as text.
- **Assumption:** the Fossi colours on the website (`--f-amber` and others) belong to another product and are not part
  of this brand.

**Not done yet:**

- Dark theme (planned; the derived `darkSurface` is ready for it).
- The orange top bar on the active tab shown in the mock-ups (needs a change in `packages/core/src/navigators/TabStack.tsx`).
- Onboarding and empty-state illustrations in the brand style; many framework SVGs still use the original Bifold navy
  and gold.
- The older fonts (Source Sans 3, GT-America, BCSans) are still bundled; removing them is a separate clean-up.
