# Sriram Advisory

A single static page introducing Think Sriram, AInternals, and Spanforge. No runtime dependencies, browser JavaScript, backend, analytics, or external fonts. This is plain static HTML, not Next.js.

## Local preview

Run `npm run dev` and open http://localhost:3000. Node.js 20 or newer is required; no installation is needed. Set `PORT` to change the port.

## Build and deploy

Run `npm run build`. Upload the contents of `dist/` to your static hosting provider. Use `sriram-advisory` as the project root if your host checks out the parent repository. Build command: `npm run build`. Publish directory: `dist`.

Configure the host to serve sriramadvisory.com with a valid TLS certificate and redirect HTTP to HTTPS. TLS is a hosting setting; it is not enabled by local HTML. Keep unknown URLs as 404 responses rather than rewriting legacy routes to this page.

### Vercel

This site is static HTML, not Next.js. Set the project's Framework Preset to **Other** and Root Directory to **sriram-advisory**. The included `vercel.json` explicitly disables framework detection, builds with `node scripts/build.mjs`, skips dependency installation, and publishes `dist/`.

A second `vercel.json` at the repository root supports projects whose Root Directory is left blank, using the corresponding nested build and output paths. Each configuration is relative to its own project root; do not mix their paths.

Commit and push the configuration, then redeploy the latest commit. If the old Next.js error persists, check that the deployment includes this commit and that Root Directory is either blank or `sriram-advisory`. Remove any old `next build` or `.next` dashboard overrides. The site does not need a `next` dependency.

## Content and brand assets

Edit `index.html` for copy and `styles.css` for layout. The supplied original PNGs are preserved in `brand/` (not deployed). The page uses 720 × 720 WebP derivatives in `assets/`, resized and compressed from those PNGs without cropping, recoloring, or recreating the artwork. Slogans embedded in the approved artwork are preserved.

`assets/spanforge.svg` is a 720 × 720 tile built from the official Spanforge mark (getspanforge.com icon) with its wordmark and tagline. Replace it with an approved logo file when one exists.

The footer intentionally uses the requested 2026 year. All three initiatives link to their canonical HTTPS addresses. The cards show one column below 1100px and three columns from 1100px. Adoptrivo was removed from the site for now; its logo files are kept in `brand/` (not deployed) for when it returns. `index.html` includes Organization JSON-LD listing each initiative.

The favicon uses the site's text initials, not a replacement initiative logo. `assets/social-preview.png` is a 1200 by 630 sharing card composed from the three logos. Sharing metadata uses the production domain; previews become publicly fetchable after deployment.

## Headers

Both `vercel.json` files set a strict Content-Security-Policy (no scripts, same-origin images and styles only), HSTS, `nosniff`, a referrer policy, a permissions policy, and one-day caching for `assets/`. If you add external images, fonts, or scripts, update the CSP. `npm run build` empties `dist/` first.

## Browser verification

`node scripts/check-browser.mjs` uses an installed Chrome instance started with `--remote-debugging-port=9223`. It checks the local site on port 3002 at 320, 375, 768, 1024, 1099, 1100, and 1440 CSS pixels, including overflow, image loading, button sizes, desktop alignment, the skip link, visible keyboard focus, and reflow equivalent to a 1440px display at 200% zoom. It also regenerates the social sharing card and saves screenshots and measurements under ignored `.qa/`. The three-column desktop layout begins at 1100px.
