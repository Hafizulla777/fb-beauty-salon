#!/usr/bin/env node
/*
 * Keeps crawler-visible HTML/JSON-LD and no-JS fallbacks aligned with config.js.
 * Runtime links already read config.js directly; run this after editing config so
 * search engines and visitors with JavaScript disabled see the same details.
 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const config = require(path.join(root, "assets/js/config.js"));
const statePath = path.join(__dirname, "sync-state.json");
const previous = fs.existsSync(statePath)
  ? JSON.parse(fs.readFileSync(statePath, "utf8"))
  : config;

const htmlFiles = ["index.html", "services.html", "about.html", "gallery.html", "contact.html", "404.html"];
const otherSyncedFiles = ["sitemap.xml", "site.webmanifest"];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function encodeMessage(message) {
  return encodeURIComponent(message).replace(/'/g, "%27");
}

function normaliseBase(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function hasPrice(service) {
  return Boolean(service && service.price !== null && service.price !== "" &&
    Number.isFinite(Number(service.price)) && Number(service.price) >= 0);
}

function formatPrice(service) {
  if (!hasPrice(service)) return "Price on enquiry";
  const amount = Number(service.price).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return `₹${amount}${service.priceMode === "starting" ? " onwards" : ""}`;
}

function regexEscape(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function timeLabel(time24) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(time24 || ""));
  if (!match) return "";
  let hour = Number(match[1]);
  const suffix = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${match[2]} ${suffix}`;
}

function getPath(object, dottedPath) {
  return dottedPath.split(".").reduce((value, key) => value && value[key], object);
}

const trackedPaths = [
  "businessName",
  "businessNameLocal",
  "tagline",
  "whatsappNumber",
  "whatsappDisplay",
  "whatsappMessage",
  "phone",
  "phoneDisplay",
  "hours.short",
  "hours.display",
  "maps.url",
  "maps.directionsUrl",
  "maps.embedUrl"
];

const replacements = [];
for (const key of trackedPaths) {
  const before = getPath(previous, key);
  const after = getPath(config, key);
  if (before && after && before !== after) {
    // Scope phone replacements to their URL scheme. A bare WhatsApp number can
    // be identical to the call number and must never rewrite tel: links.
    if (key === "whatsappNumber") {
      replacements.push([`https://wa.me/${before}`, `https://wa.me/${after}`]);
      continue;
    }
    if (key === "phone") {
      replacements.push([`tel:${before}`, `tel:${after}`]);
      continue;
    }
    replacements.push([String(before), String(after)]);
    if (key === "businessName" || key === "tagline" || key === "hours.short" || key === "hours.display") {
      replacements.push([escapeHtml(before), escapeHtml(after)]);
    }
    if (key === "whatsappMessage") {
      replacements.push([encodeMessage(before), encodeMessage(after)]);
    }
  }
}

const oldBase = normaliseBase(previous.siteUrl);
const newBase = normaliseBase(config.siteUrl);
if (oldBase && newBase && oldBase !== newBase) replacements.push([oldBase, newBase]);

const oldTime = timeLabel(previous.hours && previous.hours.closes);
const newTime = timeLabel(config.hours && config.hours.closes);
if (oldTime && newTime && oldTime !== newTime) replacements.push([oldTime, newTime]);

// Longest first prevents a short value (for example a phone number) from
// partially replacing a longer URL or formatted string.
replacements.sort((a, b) => b[0].length - a[0].length);

function applyReplacements(text) {
  let output = text;
  for (const [before, after] of replacements) {
    output = output.split(before).join(after);
  }
  return output;
}

function postalAddress() {
  const a = config.address;
  return {
    "@type": "PostalAddress",
    streetAddress: `${a.street}, ${a.locality}`,
    addressLocality: a.city,
    addressRegion: a.region,
    postalCode: a.postalCode,
    addressCountry: a.country
  };
}

function syncSchema(html) {
  return html.replace(
    /(<!-- SEO:BUSINESS_START -->\s*<script type="application\/ld\+json">)([\s\S]*?)(<\/script>\s*<!-- SEO:BUSINESS_END -->)/g,
    (full, start, jsonText, end) => {
      const graph = JSON.parse(jsonText);
      const nodes = Array.isArray(graph["@graph"]) ? graph["@graph"] : [graph];
      const business = nodes.find((node) => node["@type"] === "BeautySalon");
      if (business) {
        business["@id"] = `${newBase}/#business`;
        business.name = config.businessName;
        business.alternateName = config.businessNameLocal;
        business.url = `${newBase}/`;
        if (business.image) business.image = `${newBase}/assets/images/og-image.jpg`;
        if (business.slogan) business.slogan = config.tagline;
        business.telephone = config.phone;
        business.address = postalAddress();
        business.hasMap = config.maps.url;
        delete business.openingHours;
        business.openingHoursSpecification = [{
          "@type": "OpeningHoursSpecification",
          closes: config.hours.closes,
          description: `${config.hours.display}. ${config.hours.note}`
        }];
        if (business.hasOfferCatalog && Array.isArray(config.services)) {
          business.hasOfferCatalog.itemListElement = config.services.map((service) => {
            const offer = {
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: service.name }
            };
            if (hasPrice(service) && service.priceMode === "starting") {
              offer.priceSpecification = {
                "@type": "UnitPriceSpecification",
                minPrice: Number(service.price),
                priceCurrency: "INR"
              };
            } else if (hasPrice(service)) {
              offer.price = String(Number(service.price));
              offer.priceCurrency = "INR";
            }
            return offer;
          });
        }
        if (config.email) business.email = config.email;
        else delete business.email;
      }
      return `${start}\n${JSON.stringify(graph, null, 2)}\n  ${end}`;
    }
  );
}

function syncDataText(html) {
  const values = {
    businessName: config.businessName,
    phoneDisplay: config.phoneDisplay,
    whatsappDisplay: config.whatsappDisplay,
    hours: config.hours.display,
    email: config.email
  };
  return html.replace(
    /(<[^>]+data-config-text="([^"]+)"[^>]*>)([\s\S]*?)(<\/[^>]+>)/g,
    (full, open, key, content, close) => values[key]
      ? `${open}${escapeHtml(values[key])}${close}`
      : full
  );
}

function syncServicePrices(html) {
  for (const service of config.services || []) {
    const id = regexEscape(service.id);
    const pattern = new RegExp(`(<[^>]+data-service-price="${id}"[^>]*>)([\\s\\S]*?)(</[^>]+>)`, "g");
    html = html.replace(pattern, (full, open, content, close) => `${open}${escapeHtml(formatPrice(service))}${close}`);
  }
  return html;
}

for (const file of [...htmlFiles, ...otherSyncedFiles]) {
  const filePath = path.join(root, file);
  let text = fs.readFileSync(filePath, "utf8");
  text = applyReplacements(text);
  if (file.endsWith(".html")) {
    // Deterministic no-JS fallbacks, even if a previous edit was manual.
    text = text.replace(/https:\/\/wa\.me\/\d+/g, `https://wa.me/${config.whatsappNumber}`);
    text = text.replace(/href="tel:[^"]+"/g, `href="tel:${config.phone}"`);
    text = syncDataText(text);
    text = syncServicePrices(text);
    text = syncSchema(text);
  }
  fs.writeFileSync(filePath, text);
}

fs.writeFileSync(
  path.join(root, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /scripts/\n\nSitemap: ${newBase}/sitemap.xml\n`
);
fs.writeFileSync(statePath, JSON.stringify(config, null, 2) + "\n");

console.log(`Synced ${htmlFiles.length} HTML pages, sitemap.xml, robots.txt and site.webmanifest.`);
console.log(`WhatsApp: ${config.whatsappDisplay} | Calls: ${config.phoneDisplay}`);
const pricedCount = (config.services || []).filter(hasPrice).length;
console.log(`Price menu: ${pricedCount}/${(config.services || []).length} services priced`);
console.log(`Analytics: ${config.analyticsId ? config.analyticsId : "disabled (safe no-op)"}`);
