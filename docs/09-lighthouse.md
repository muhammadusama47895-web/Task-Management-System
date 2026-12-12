# 9. Lighthouse & page speed

Tool: Google Lighthouse 13.8 (headless Chrome). Reports: `evidence/lighthouse/*.report.html` (open in a browser) and
PNG captures. Signed-in pages were audited with a Lighthouse *user flow* (`e2e/lighthouse-dashboard.mjs`).

## Results
| Target | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| Live Vercel site (original frontend) – `/login`, mobile | 72 | 95 | 100 | 91 |
| Live Vercel site – `/login`, desktop | 72 | 96 | 100 | 91 |
| New production build (Docker) **before** optimisation – mobile | 93 | 95 | 100 | 91 |
| New production build **before** – desktop | 83 | 96 | 96 | 91 |
| **Final** – `/login`, mobile | **96** (94–99 across runs) | **100** | **100** | **100** |
| **Final** – `/login`, desktop | **100** | **100** | **100** | **100** |
| **Final** – Admin dashboard (signed in), desktop | **99** | **100** | **100** | **100** |
| **Final** – Employee dashboard (signed in), desktop | **100** | **100** | **100** | **100** |

Final key metrics (login, mobile): FCP 0.8 s (was 2.5 s), LCP 2.5 s. Dashboards: LCP 0.8 s, TBT 0 ms.
Mobile performance varies a few points between runs because Lighthouse simulates a slow device and network.
Note: localhost has no real network latency, so compare *before vs after on the same target*, not Docker vs Vercel.
The live Vercel site will be re-audited after deployment (see [Deployment guide](13-deployment.md)).
Final reports: `evidence/lighthouse/final-*.html|json|png`.

## Problems found and optimisations made
| Lighthouse finding | Fix | Effect |
|---|---|---|
| Render-blocking Google Fonts stylesheet (≈1.6–1.9 s) | Self-host Inter via `@fontsource-variable/inter` (bundled by Vite) | FCP 2.5 s → 0.8 s (mobile) |
| Console error (font file failed to load from `fonts.gstatic.com`) | Same – no third-party font request | Best Practices 96 → 100 |
| `robots.txt` invalid (SPA served HTML) | Added `public/robots.txt` | SEO 91 → 100 |
| 24 KiB unused JS on the login page | `socket.io-client` loaded with dynamic `import()` only after sign-in | Main chunk 102 KB → 60 KB |
| Progress bars without accessible names | `aria-label` on `ProgressBar` | Dashboard a11y 92 → 96 |
| Pie-chart slices (`role=img`) without alt text | `aria-label` on each slice + text summary | `svg-img-alt` passes |
| Brand orange `#F97316` ≈ 2.8:1 with white text | Brand → Tailwind orange-700 `#C2410C` (5.18:1), hover orange-800; original kept as `brand-light` for text on the dark navy panels (6.33:1) | `color-contrast` passes |
| Avatar initials, sidebar labels, trend and overdue texts below 4.5:1 | 700-shades of the same hues (green, cyan, yellow, red), slate-400 on navy; stored avatar colours migrated | Accessibility **100** on all audited pages |

Already in place in the original frontend and kept: route-level code splitting (`React.lazy` per page), vendor chunks
(`react`, `charts`), small SVG favicon, no large images. NGINX adds gzip and long-term caching of hashed assets.

## Remaining notes
- Chart fill colours (e.g. the orange "Created" bars, amber "Pending") were left unchanged – they are graphics with
  legends and numbers, not text, and Lighthouse does not flag them. Strictly, WCAG 1.4.11 asks 3:1 for meaningful
  graphics; amber `#F59E0B` and orange `#F97316` on white are below that.
- Lighthouse's experimental "Agentic Browsing" category (llms.txt etc.) is not one of the four assessed categories.
- Contrast decisions are guarded by `src/tests/contrast.test.js`.
