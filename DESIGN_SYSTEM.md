# PURLA Design System & Plush Component Architecture

## 1. Six-Material System
PURLA uses six tactile materials consistently across Web (`src/`) and Android Expo (`apps/android/`):
1. **Plush Fur** (`plum_fur.jpg`, `raspberry_fur.jpg`, `rose_shell_fur.jpg`) — Primary navigation badges, active tab tiles, and call accept/primary triggers.
2. **Short Velvet** (CSS radial lighting + subtle woven noise / Android `surfacePlush` & `velvetShell`) — Structural drawers, sidebars, cards, and modals.
3. **Diamond-Quilted Fabric** (`quilted_fabric.jpg`) — Reply quote boxes, empty states, call audio cards, and structured highlights.
4. **Champagne Satin** (`champagneCream` / `#F7E8DC`) — Verified share buttons, Sound Studio accents, and secondary highlight CTAs.
5. **Floral Embroidery** (`embroidery.jpg`) — Embroidered avatar rings, discovery rank cards, and plush sticker cards.
6. **Translucent Velvet Overlays** (`velvet-overlay`) — Floating toolbars, call glass sheets, and modal backdrops.

## 2. Core Plush Component Library
### Web (`src/components/plush/`)
- `PlushControls.tsx`: `PlushButton` (`primary`, `velvet`, `champagne`, `secondary`, `danger`, `ghost`, `fab`, `loading`, `disabled`), `PlushIconButton` (`fur`, `velvet`, `champagne`, `danger`), `PlushToggle`, `PlushCheckbox`, `PlushRadio`, `PlushSlider`, `PlushSegmentedControl`, `PlushSelect`, `PlushDropdown`, `PlushSearchField`, `PlushTextField`, `PlushTextArea`, `PlushCard`, `PlushDialog`, `PlushBottomSheet`, `PlushTooltip`, `PlushBadge`, `PlushProgress`, `PlushLoader`, `PlushMediaControls`.
- `PlushEmojiSystem.tsx`: 22 custom 3D sculpted SVG artworks (`PlushArtwork`), `PlushEmojiGlyph`, `PlushReaction`, `PlushEmojiPicker` (search, Recent, Frequent, Favorites, Categories, Sticker Packs), `PlushStickerPicker`.
- `PlushMessageBubble.tsx`: Distinct incoming velvet vs. outgoing plush fur bubbles, `[STICKER:<id>]` 3D sticker cards, quilted reply previews, `PlushMediaControls` voice-note scrubber, embroidered document cards, 3D reaction chips, and `PlushCheckbox` multi-message selection.

### Android Expo (`apps/android/src/components/`)
- `AndroidPlush.tsx`: Native tiled texture surfaces (`PlushTextureOverlay`), `PlushCushionCard` (`surfacePlush`, `velvetShell`, `quilted`, `embroidery`, `satin`, `raspberry`), `PlushAvatar` (optional embroidered stitched ring), and `PurlaAppIcon`.
- `PlushKit.tsx`: `PlushButton`, `PlushIconButton`, `PlushToggle`, `PlushCheckbox`, `PlushRadio`, `PlushSegmentedControl`, `PlushSelect` modal sheet, `PlushSearchField`, `PlushBadge`, `PlushProgress`, `PlushLoader`, `PlushArtworkView`, `PlushEmojiPicker`, and `PlushMessageBubble`.

## 3. Notification Sound Studio & Immersive Calling UI
- **Notification Sound Studio** (`src/components/SettingsAndPrivacyCenter.tsx`, `apps/android/app/notifications.tsx`): 6 sound categories (`Soft`, `Playful`, `Classic`, `Elegant`, `Gentle`, `Unique PURLA`), live synthesized Web Audio preview (`src/utils/soundEngine.ts`) / haptic pulse wave, animated waveform bars, Quiet Hours time selectors, and persisted `notificationTone`.
- **Immersive Calling UI** (`src/components/CallOverlay.tsx`, `apps/android/app/call.tsx`): Full-viewport composed screens covering all 7 call states (`outgoing_voice`, `incoming_voice`, `active_voice`, `incoming_video`, `active_video`, `reconnecting`, `missed`) with breathing embroidered avatar, 12-bar audio waveform, PiP camera preview, Mute, Speaker, Camera, Flip Camera, Message shortcut, and crimson End Call button.
