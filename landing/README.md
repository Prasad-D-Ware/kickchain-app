# Kickchain — Landing

The marketing landing page for Kickchain, as a standalone **Next.js (App Router)** app,
deployable to Vercel independently of the Expo mobile app.

- Framework: Next.js 15 (App Router), React 19
- Styling: Tailwind v4 + a bespoke `app/globals.css` design layer
- Fonts: Oswald + Bodoni Moda via `next/font` (self-hosted, no layout shift)
- Output: fully static prerender (`○ (Static)`)

## Develop

```bash
cd landing
npm install
npm run dev        # http://localhost:3000
```

## Build

```bash
npm run build      # static prerender
npm start          # serve the production build
```

## Deploy to Vercel

This app lives in a **subdirectory** of a larger repo, so point Vercel at it:

**Option A — Dashboard**
1. Import the Git repo into Vercel.
2. Set **Root Directory** = `landing`.
3. Framework preset auto-detects **Next.js**. Deploy.

**Option B — CLI**
```bash
cd landing
npx vercel        # first run links the project
npx vercel --prod # production deploy
```

No environment variables are required. Update the canonical URL in
`app/layout.tsx` (`metadataBase`) once the domain is assigned so OpenGraph/Twitter
tags resolve correctly.

## Structure

```
landing/
  app/
    layout.tsx     # fonts + metadata (title, OG, theme-color)
    page.tsx       # hero, loop, system, rarity floor, footer
    globals.css    # brand tokens, layout, card visuals, motion
  components/
    Card.tsx       # rarity-tiered prediction card
  lib/
    data.ts        # showcase cards, loop, pillars, rarity legend, palette
  public/cardart/  # hero art per rarity (common/rare/epic/legendary.png)
```

## Notes

- Reveal motion animates **position only** (never opacity), so text is always
  visible even if animations don't run. Respects `prefers-reduced-motion`.
- Card art is shared with the mobile app / crank NFT renderer (`assets/cardart/*-v2.png`).
  If the art updates there, re-copy into `public/cardart/`.
