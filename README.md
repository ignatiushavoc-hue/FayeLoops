# Faye Loops

A responsive crochet storefront prototype built with React, TypeScript and Vite. The wordmark is temporary until the studio supplies its logo.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
```

## Cloudflare Pages

Build command: `npm run build`  
Output directory: `dist`  
Production branch: `main`

The build pre-renders the storefront into `dist/index.html`, then checks page
anchors, assets and launch metadata. The client hydrates the same markup.

## Launch URL and sharing

Canonical, social metadata, structured data, robots and sitemap currently use
`https://fayeloops.pages.dev/`. Update `index.html`, `public/robots.txt` and
`public/sitemap.xml` together when the custom domain is confirmed.
The favicon, Apple touch icon and social card are temporary artwork. Replace
them with approved brand assets before launch.

## Design system

The shared layout uses 12 columns on desktop, 8 on tablet and 4 on mobile. Spacing uses 8px increments with small optical adjustments. Fraunces supplies the editorial headings and DM Sans supplies the interface text. Both fonts are bundled locally through Fontsource.

The shared tokens live in `src/tokens.css`. Surfaces use 16px corners, buttons use pill corners, and controls have a 48px minimum target. The mobile bag and product drawer opens as a bottom sheet with safe-area padding. Interface icons use Lucide through `src/Icons.tsx`.

Purple primary buttons keep their base colour while a metallic band sweeps once to the right on hover and keyboard focus. The band resets out of view without a reverse sweep. Reduced-motion users see the base button without animation.

## Editorial storefront

The rack has been removed. The hero uses original crochet illustrations as
temporary artwork. Replace them with approved studio photography when available.
The collection and custom studio load interactive 3D previews near the viewport.
The previews fall back to SVG when WebGL is unavailable.

The theme initializes before the page renders and follows the system preference
until a visitor chooses a theme. The choice is saved locally.

The main layout lives in `src/EditorialHero.tsx`, `src/App.tsx` and
`src/styles.css`. Theme tokens live in `src/tokens.css`. Custom selectors
are in `src/StudioSelect.tsx`.

## Prototype boundaries

Product names, prices and shades are samples for studio review. Hero artwork
and 3D models are illustrative prototypes until approved product imagery is available.

The bag lives in the current page session. Custom requests download as text drafts. Checkout, Supabase, Paystack and email delivery are not connected.
