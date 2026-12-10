# Bioarchitecture: a field guide to grown buildings

A scroll-driven web zine: five buildings, five organisms. Built from the Figma "zine / final" frames with GSAP (ScrollTrigger, SplitText, DrawSVG, CustomEase) and Lenis.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Structure

- `index.html`: all content, semantic markup
- `src/style.css`: tokens (mirroring the Figma variables and text styles), grid, chapter layouts
- `src/specimens.js`: procedural geometry for the loader lattice, the Ch IV hex mask and the Ch V weave reveal
- `src/main.js`: motion: loader, cover, menu, contents preview, and one signature reveal per chapter
- `public/img/`: photography exported from the Figma file

## Signature reveals

| Chapter | Organism | Reveal |
|---|---|---|
| I · The Gherkin | Venus' flower basket | Diagrid wipe: 30° bands part (scrubbed on the hero) |
| II · Lotus Temple | Sacred lotus | Petal iris: 9-lobed clip-path unfolds from the centre |
| III · Tao Zhu Yin Yuan | Double helix | Rotate-settle: image slices lock from 4.5° steps to 0° |
| IV · Eden Project | Radiolaria | Cell inflate: hex mask cells scale outward from a seed |
| V · Bird's Nest | The woven nest | Weave draw: strands draw first, the photo fades in beneath |

`prefers-reduced-motion` disables smooth scroll and scrubbing; every reveal becomes a 320ms fade.

Photography credits and licences are listed in the colophon at the end of the site.
