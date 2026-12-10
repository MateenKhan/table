# Image SEO Findings

## Current State

### HIGH: No OG image / social preview image
- **Status**: No `og:image` meta tag, no preview image file
- **Impact**: Social shares on Twitter/LinkedIn/Slack show no preview — dramatically reduces click-through
- **Fix**: Create a 1200x630px screenshot of the table in action, save as `public/og-image.png`

### HIGH: No favicon for the demo site
- **Status**: Only `website/static/img/favicon.ico` exists (for docs site), no favicon in `public/` for the demo
- **Impact**: Browser tabs show generic icon, bookmarks look unprofessional, trust signal missing
- **Fix**: Create `public/favicon.svg` (vector, scalable) + `public/favicon.ico` (legacy) + `public/apple-touch-icon.png` (180x180)

### PASS: Dynamic images have alt text
- `AttachmentLightbox.tsx:152` — `alt={name}` ✓
- `AttachmentCell.tsx:307` — `alt={value.name}` ✓
- `EditableCell.tsx:748` — `alt={value.name}` ✓
- All dynamically rendered images use descriptive alt text from the data

### MEDIUM: No static hero/feature images
- **Status**: The page has no static images (it's all interactive UI)
- **Impact**: No image search traffic, no visual content for AI engines
- **Fix**: Add feature screenshots or illustrations that can rank in Google Images

### LOW: No image optimization pipeline
- **Status**: No WebP/AVIF conversion, no `<picture>` elements
- **Impact**: Minimal since there are currently no static images
- **Fix**: When adding images, use `<picture>` with WebP source and PNG fallback
