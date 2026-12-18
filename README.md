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

## Design system

The shared layout uses 12 columns on desktop, 8 on tablet and 4 on mobile. Spacing uses 8px increments with small optical adjustments. Fraunces supplies the editorial headings and DM Sans supplies the interface text. Both fonts are bundled locally through Fontsource.

Purple primary buttons sweep a metallic band across on hover and keyboard focus, then return it on exit. Reduced-motion users receive a stationary highlight. Rack sway takes 5 seconds per cycle and stops during interaction.

## Prototype boundaries

Product names, prices and shades are samples for studio review. Crochet artwork is original SVG illustration and can be replaced with approved photography.

The bag lives in the current page session. Custom requests download as text drafts. Checkout, Supabase, Paystack and email delivery are not connected.
