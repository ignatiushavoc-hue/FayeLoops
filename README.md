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

## Interactive rail

The rail loads a separate Three.js scene near the viewport. It uses curved,
depth-mapped meshes with a surface atlas prepared from the supplied generated
reference, plus a modeled metal rail and a wall texture. The pieces swing as
damped pendulums. A small surface movement follows the hanging fabric. This is a
lightweight approximation, without a full cloth solver or scanned 360-degree
models.

The scene pauses offscreen and in hidden tabs. It respects reduced motion, has
a manual pause control and falls back to the SVG rack if WebGL or the artwork
cannot load. On small screens the rail scrolls sideways. The photo atlas and
wall are compressed WebP files in `src/assets`. `rail-layout.json` records each
piece’s atlas bounds and pivot. Replace the artwork and layout together when
approved studio photos are available.

## Prototype boundaries

Product names, prices and shades are samples for studio review. Rail artwork
comes from the supplied generated reference. The collection and drawer use SVG
illustrations until approved product photography is available.

The bag lives in the current page session. Custom requests download as text drafts. Checkout, Supabase, Paystack and email delivery are not connected.
