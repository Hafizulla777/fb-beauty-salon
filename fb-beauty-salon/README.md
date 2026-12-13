# FB Beauty Salon — Static Website

A complete, mobile-first website for **FB Beauty Salon / ఫ్బ బ్యూటీ సలోన్**, a women-owned beauty parlour in **SR Nagar, Ameerpet, Hyderabad**.

Built with plain HTML, modern CSS and minimal vanilla JavaScript. There is **no framework, package install, database or build step** required to publish it.

## Design choices

- **Layout:** magazine-style editorial, with numbered sections, strong rules and asymmetric image/text grids
- **Palette:** soft blush and deep plum, with high-contrast plum CTAs and a functional WhatsApp-green floating button
- **Type:** system serif headings with a system sans-serif body, plus a self-hosted Telugu fallback webfont (`font-display: swap`; local Noto Telugu is used first on Android)
- **Hero:** three-image mosaic with the tagline, local keywords and a prominent WhatsApp CTA

## Important: current test configuration

- **WhatsApp booking target:** **+91 91005 27275** (`919100527275`) — the owner’s test number requested in the brief
- **Click-to-call business phone:** **091107 32424** (`+919110732424`)
- **Google Analytics:** disabled safely until a real GA4 Measurement ID is entered

All WhatsApp CTAs, service buttons, floating buttons and the enquiry form use the test number. Test on both a phone with WhatsApp installed and a desktop browser. **Before public launch, swap in the salon’s actual WhatsApp number** using the steps below.

## Preview locally

From this folder, run either:

```bash
python3 -m http.server 8080
```

or any static server, then open `http://localhost:8080`.

Opening `index.html` directly also shows the content and working direct links, but a local HTTP server is recommended for testing the manifest and all browser behaviour.

## Folder structure

```text
fb-beauty-salon/
├── index.html                 # Home + full LocalBusiness/BeautySalon schema
├── services.html              # 8-service basic price menu + quick/guided CTAs
├── about.html                 # Women-owned story, team approach and why choose us
├── gallery.html               # Swappable 6-image placeholder grid
├── contact.html               # 3-step WhatsApp booking, call, hours and map
├── 404.html                   # Friendly not-found page
├── assets/
│   ├── css/styles.css         # Complete responsive editorial theme
│   ├── js/config.js           # ★ BUSINESS, ANALYTICS & PRICE CONFIGURATION
│   ├── js/main.js             # Nav, links, analytics, map and WhatsApp form
│   ├── fonts/                 # Self-hosted Telugu fallback + SIL OFL licence
│   └── images/                # Local WebP + JPEG images, icons and OG image
├── scripts/
│   ├── sync-config.cjs        # Syncs static SEO/fallbacks after config edits
│   ├── sync-state.json        # Tracks previous values for safe replacements
│   └── validate-site.cjs      # Zero-dependency site QA
├── site.webmanifest           # Installable mobile metadata
├── sitemap.xml                # Five indexable page URLs
├── robots.txt                 # Crawl rules + sitemap location
├── vercel.json                # Optional Vercel caching/security headers
└── package.json               # Optional `npm run sync` and `npm test` shortcuts
```

---

## 1. Change business details / swap WhatsApp after testing

Edit **`assets/js/config.js`**. This is the central place for the business name, WhatsApp number, call number and analytics ID.

### Swap the WhatsApp number

Change these two fields:

```js
whatsappNumber: "919110732424",   // Example only: use the salon's real WhatsApp, country code + digits only
whatsappDisplay: "+91 91107 32424"
```

Do not include `+`, spaces or dashes in `whatsappNumber`. Then run:

```bash
node scripts/sync-config.cjs
# or: npm run sync
```

The browser updates all dynamic links immediately from `config.js`. The sync command also updates crawler-visible HTML, no-JavaScript fallbacks, JSON-LD, the sitemap and `robots.txt`. Keep `scripts/sync-state.json` in the project so future replacements know the previous values.

### Change call number, business name or domain

Edit `phone`, `phoneDisplay`, `businessName`, or `siteUrl` in `config.js`, then run `npm run sync` and `npm test`.

- **`siteUrl`** currently uses the website supplied in the brief: `https://fb-beauty-salon.grexa.site`. Change it to the final HTTPS domain before submitting the sitemap to Google Search Console.
- For an **address change**, update `config.js` plus the visible `<address>` blocks in `contact.html` and each page footer, then run the sync script to update JSON-LD.
- If an optional **email** is added, set `email` in `config.js` and add a visible `mailto:` link where wanted.

### Validate after any edit

```bash
npm test
# Equivalent: node scripts/validate-site.cjs
```

The test checks all local files and anchors, unique titles/descriptions, heading counts, image alt text and dimensions, JSON-LD syntax and required fields, sitemap URLs, JavaScript syntax and analytics safety.

---

## 2. Enable Google Analytics (GA4)

In `assets/js/config.js`, set:

```js
analyticsId: "G-YOUR_REAL_ID"
```

Leave it as `""` to keep analytics completely off. A placeholder such as `G-XXXXXXXXXX` is intentionally rejected, so the site never sends data to a fake property. When a valid ID is present, the GA4 script loads asynchronously. The loader also respects a browser’s `Do Not Track = 1` setting.

### Events already wired

| GA4 event | When it fires | Useful parameters |
|---|---|---|
| `whatsapp_click` | Header, hero, quick-service, CTA, contact, guided-form and floating WhatsApp clicks | `link_location`, `service_name`, `price_visible`, `page_path` |
| `booking_service_select` | A visitor chooses **Select & book** in the price menu | `service_id`, `service_name`, `price_visible` |
| `booking_flow_start` | Guided booking starts from the price menu or form | `source`, `service_name` |
| `booking_step_complete` | A valid guided step advances or is submitted | `step_number`, `step_name`, `service_name`, `price_visible` |
| `call_click` | Any `tel:` CTA | `link_location`, `page_path` |
| `form_submission` | Valid guided booking review submitted | `form_name`, `service_name`, `price_visible`, `flexible_slot`, `has_preferred_date` |
| `map_directions_click` | Google Maps directions links | `link_location`, `page_path` |
| `map_embed_load` | Visitor chooses to load the interactive map | `link_location`, `page_path` |
| `review_link_click` | Links to the supplied Google review profile | `link_location`, `page_path` |

**Privacy:** visitor names and free-text enquiry notes are never sent to analytics.

To verify events without a GA4 ID, open the site with `?debugAnalytics=1` and check the browser console, or run this in DevTools:

```js
window.addEventListener("fb:analytics", (event) => console.log(event.detail));
```

In GA4, mark `form_submission`, `whatsapp_click`, `call_click` and `map_directions_click` as key events if they are business goals. Use the three `booking_*` events to inspect the booking funnel.

---

## 3. Replace the sample images

**All six supplied photographs are original sample/placeholder imagery, not photographs of the actual FB Beauty Salon premises or clients.** Replace them with genuine salon photos before public launch. Use client photos only with permission.

Each image slot uses three local files for fast responsive loading:

| Base name in `assets/images/` | Subject / where used | Large file | Small file |
|---|---|---|---|
| `salon-interior` | Home mosaic, About hero, Gallery | `1200 × 670` | `720 × 402` |
| `hair-styling` | Home main hero, About, Gallery | `768 × 1376` | `480 × 860` |
| `facial-care` | Home mosaic, Gallery | `768 × 1376` | `480 × 860` |
| `hair-treatment` | Services hero, Gallery | `1200 × 670` | `720 × 402` |
| `grooming-detail` | Home trust section, Gallery | `1200 × 670` | `720 × 402` |
| `occasion-styling` | Services, Gallery hero and tile | `768 × 1376` | `480 × 860` |

For each base name, replace:

- `NAME.webp` — large WebP, quality around 78–82
- `NAME-sm.webp` — small WebP for phones
- `NAME.jpg` — progressive JPEG fallback

Also update the HTML `width` and `height` attributes if you choose different dimensions, and rewrite every `alt` attribute to describe the **real** photo. Keep exported images below roughly **120 KB each** where possible. Portrait phone photos work well; CSS uses `object-fit: cover` for neat crops.

Example with ImageMagick for a portrait slot:

```bash
convert my-real-photo.jpg -auto-orient -resize "768x1376^" -gravity center -extent 768x1376 \
  -strip -quality 80 assets/images/hair-styling.webp
convert assets/images/hair-styling.webp -resize 480x860 -quality 78 assets/images/hair-styling-sm.webp
convert assets/images/hair-styling.webp -strip -interlace Plane -quality 82 assets/images/hair-styling.jpg
```

### After adding real gallery photos

In `gallery.html`:

1. Delete the `<div class="placeholder-notice">…</div>` owner note.
2. Delete every `<span class="placeholder-badge">Sample image</span>`.
3. Replace “Placeholder photo of …” in each `alt` attribute with an accurate description.

Also replace **`assets/images/og-image.jpg`** with a branded `1200 × 630` social-sharing image (ideally under 300 KB) so WhatsApp/Facebook link previews show the real salon. Replace `favicon.svg`, `icon-192.png` and `icon-512.png` if the business supplies an official logo.

---

## 4. Services, prices, hours and map

### Add or edit basic service prices

The owner chose **real ₹ prices for all 8 services**, but the actual amounts have not been supplied yet. Every `price` therefore remains `null` and displays **“Price on enquiry”** rather than an invented number.

Edit the `services` array in **`assets/js/config.js`**:

```js
services: [
  { id: "haircuts", name: "Haircuts & Hair Styling", price: 399, priceMode: "fixed" },
  { id: "straightening", name: "Permanent Hair Straightening", price: 2500, priceMode: "starting" },
  // …the other confirmed services
]
```

- **`price: null`** → shows `Price on enquiry` and asks for the rate on WhatsApp.
- **`price: 399, priceMode: "fixed"`** → shows `₹399` and `Basic price: ₹399` in the booking message.
- **`price: 2500, priceMode: "starting"`** → shows `₹2,500 onwards` and `Starting price: ₹2,500 onwards`.

After editing, run:

```bash
npm run sync && npm test
```

One sync updates the Services price cards, guided-form service choices, static/no-JS fallbacks, quick WhatsApp messages, booking review, and JSON-LD Offers. Fixed rates become `Offer.price`; starting rates use `UnitPriceSpecification.minPrice`.

**Service IDs used in guided-booking links:** `haircuts`, `hair-care`, `hair-treatments`, `straightening`, `facials` (Hydra Facial), `korean-facial`, `personal-care`, `occasion-styling`.

If adding or renaming a service, update `config.js`, its `.service-row` in `services.html`, and its radio card in `contact.html`, keeping the same unique ID in all three places. Then run the sync and validation commands.

### Guided booking flow + instant WhatsApp

The chosen booking experience is now live:

1. **Services price menu:** every service has **Select & book** and **Quick WhatsApp**.
2. **Select & book:** opens `contact.html?service=SERVICE_ID#booking` with that service pre-selected and starts at **Step 2: Preferred visit**.
3. **Generic guided booking:** **Step 1 Service → Step 2 Visit → Step 3 Details & review**.
4. **Flexible scheduling:** visitors can either request a specific date/time or tick **I’m flexible**.
5. **Review:** service, listed price/price enquiry, visit preference and name update live before submission.
6. **WhatsApp handoff:** the final button opens the test WhatsApp number with a structured booking request. A post-submit panel reminds the visitor to tap **Send** and wait for the salon’s confirmation, with retry and reset actions.
7. **Instant alternative:** header, hero, floating and per-service **Quick WhatsApp** buttons still open WhatsApp immediately.

Names, notes and full WhatsApp URLs are never stored by the site or sent to analytics. With JavaScript disabled, the multi-step form is replaced by a direct WhatsApp fallback.

### Complete opening hours

Only **“Closes 8 PM”** was provided. The website does not guess an opening time or weekly working days. Once confirmed, update `hours` in `config.js`, run `npm run sync`, and replace the limited `openingHoursSpecification` in `index.html` and `contact.html` with full entries, for example:

```json
{
  "@type": "OpeningHoursSpecification",
  "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  "opens": "10:00",
  "closes": "20:00"
}
```

Only use days/times the owner confirms.

### Google Maps link and embed

The brief included the address and Plus Code (`CCRX+H6 Hyderabad, Telangana`) but not the exact Business Profile share URL. The config contains working address-based search, directions and embed URLs. For best accuracy:

1. Open the exact FB Beauty Salon Google Business Profile → **Share** → copy link.
2. Replace `maps.url` in `config.js`; update `directionsUrl` / `embedUrl` if needed.
3. Run `npm run sync`.

The Contact page uses a **click-to-load Google Map facade** to avoid a heavy third-party download on initial page load. With JavaScript disabled, a standard embedded map is rendered through `<noscript>`.

---

## 5. Deploy to any static host

Upload the **contents** of `fb-beauty-salon/` so `index.html` sits at the web root. Do not upload `assets/images/source/` (original working files); it is excluded in `.gitignore` and not required by the site.

### Vercel

- **Git import:** push this folder to a repository → Vercel → **Add New Project** → import it.
- **Framework preset:** `Other`
- **Build command:** leave empty
- **Output directory:** leave as project root (`./`)
- `vercel.json` already includes sensible security headers and static asset caching.

CLI alternative from this folder:

```bash
npx vercel --prod
```

### Netlify / Cloudflare Pages

- Drag and drop the folder into Netlify Drop, **or** connect the repository.
- Build command: none. Publish directory: project root (`/` or `./`).
- Cloudflare Pages: Framework preset `None`, build command empty, output directory `/`.

### GitHub Pages

Push the files to a repository and enable **Settings → Pages → Deploy from a branch** (`/root`). All navigation and assets use relative paths, so project subpaths work. Set the final Pages/custom-domain URL in `config.js` and run `npm run sync` for canonical URLs and the sitemap.

### cPanel / Hostinger / traditional hosting

Upload all site files into `public_html/` (or the domain’s document root). Confirm that `https://yourdomain.com/`, `/services.html`, `/contact.html`, `/sitemap.xml` and `/robots.txt` all load over HTTPS.

---

## Built-in quality features

- Five linked pages plus a custom `404.html`, an 8-service config-driven price menu, and a tested 3-step guided WhatsApp flow with instant booking alternatives
- Mobile navigation with keyboard/Escape support and a no-JavaScript fallback
- Minimum 48–56 px primary touch targets, visible focus states, skip link and reduced-motion support
- Responsive local WebP images, JPEG fallbacks, explicit image dimensions and lazy loading below the fold
- No external font/CSS/framework requests (the Telugu subset is self-hosted under the SIL OFL in `assets/fonts/OFL.txt`); only Google Maps (on demand) and GA4 (when configured) use third parties
- Unique SEO titles/descriptions, canonical URLs, Open Graph metadata, breadcrumbs and `BeautySalon` (`LocalBusiness`) JSON-LD
- Real supplied details only: women-owned status, SR Nagar landmarks, 4.9 Google rating / 307 reviews and verbatim review excerpts
- English copy with helpful Telugu (`తెలుగు`) phrases

## Details still needed from the owner before final launch

1. **Confirm WhatsApp test**, then provide the salon’s real booking WhatsApp number.
2. **Real GA4 Measurement ID** if analytics is wanted.
3. **All eight basic ₹ service amounts** chosen by the owner; the flow and pricing slots are ready, but no rates have been invented.
4. **Owner / senior stylist name and qualifications** to expand the About page; none were invented.
5. **Full weekly opening schedule and weekly holiday**; only the 8:00 PM closing time was provided.
6. **Exact Google Business Profile share link** to replace the address-based Maps URL.
7. **Real salon, team and approved client photos** to replace every sample image and remove Gallery placeholder labels.
8. **Final production domain**, business email (optional), and a quick check that the static Google rating/review count is still current.
