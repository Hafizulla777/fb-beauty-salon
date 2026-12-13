#!/usr/bin/env node
/* Zero-dependency static QA: links, anchors, SEO, schema, images and config. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const config = require(path.join(root, "assets/js/config.js"));
const corePages = ["index.html", "services.html", "about.html", "gallery.html", "contact.html"];
const pages = [...corePages, "404.html"];
const errors = [];
const titles = new Map();
const descriptions = new Map();
const documents = new Map();

function fail(message) { errors.push(message); }
function read(file) { return fs.readFileSync(path.join(root, file), "utf8"); }
function hasPrice(service) {
  return Boolean(service && service.price !== null && service.price !== "" &&
    Number.isFinite(Number(service.price)) && Number(service.price) >= 0);
}
function formatPrice(service) {
  if (!hasPrice(service)) return "Price on enquiry";
  const amount = Number(service.price).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return `₹${amount}${service.priceMode === "starting" ? " onwards" : ""}`;
}

function localTarget(fromFile, url) {
  const clean = url.split("#")[0].split("?")[0];
  if (!clean) return fromFile;
  return path.normalize(path.join(path.dirname(fromFile), clean));
}

for (const file of pages) {
  const html = read(file);
  documents.set(file, html);
  const ids = new Set();
  for (const match of html.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(match[1])) fail(`${file}: duplicate id "${match[1]}"`);
    ids.add(match[1]);
  }

  const h1Count = (html.match(/<h1\b/g) || []).length;
  if (h1Count !== 1) fail(`${file}: expected exactly one <h1>, found ${h1Count}`);
  if (!/<html[^>]+lang="en"/.test(html)) fail(`${file}: missing html lang="en"`);
  if (!/name="viewport"/.test(html)) fail(`${file}: missing viewport meta`);
  if (!/class="floating-whatsapp js-whatsapp-link"/.test(html)) fail(`${file}: missing floating WhatsApp button`);
  if (!/assets\/js\/config\.js/.test(html) || !/assets\/js\/main\.js/.test(html)) fail(`${file}: missing config/main scripts`);
  if (!/class="skip-link"/.test(html)) fail(`${file}: missing skip link`);
  if (/lorem ipsum/i.test(html)) fail(`${file}: contains lorem ipsum`);

  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1]?.trim();
  if (!title) fail(`${file}: missing <title>`);
  else if (titles.has(title)) fail(`${file}: duplicate title with ${titles.get(title)}`);
  else titles.set(title, file);

  const description = /<meta name="description" content="([^"]+)">/.exec(html)?.[1]?.trim();
  if (!description || description.length < 70) fail(`${file}: missing or short meta description`);
  else if (descriptions.has(description)) fail(`${file}: duplicate meta description with ${descriptions.get(description)}`);
  else descriptions.set(description, file);

  if (corePages.includes(file)) {
    if (!/<link rel="canonical" href="https?:\/\//.test(html)) fail(`${file}: missing absolute canonical URL`);
    if (!/name="robots" content="index, follow/.test(html)) fail(`${file}: core page is not indexable`);
    for (const navPage of corePages) {
      if (!html.includes(`href="${navPage}"`)) fail(`${file}: no link to ${navPage}`);
    }
  }

  for (const match of html.matchAll(/https:\/\/wa\.me\/(\d+)/g)) {
    if (match[1] !== config.whatsappNumber) fail(`${file}: static WhatsApp number ${match[1]} differs from config.js; run npm run sync`);
  }
  for (const match of html.matchAll(/href="tel:([^"]+)"/g)) {
    if (match[1] !== config.phone) fail(`${file}: static call number ${match[1]} differs from config.js; run npm run sync`);
  }

  for (const match of html.matchAll(/<[^>]+data-service-price="([^"]+)"[^>]*>([^<]*)<\/[^>]+>/g)) {
    const service = (config.services || []).find((item) => item.id === match[1]);
    if (!service) fail(`${file}: unknown data-service-price="${match[1]}"`);
    else if (match[2].trim() !== formatPrice(service)) fail(`${file}: static price for ${match[1]} differs from config.js; run npm run sync`);
  }
  if (file === "services.html") {
    for (const service of config.services || []) {
      if (!html.includes(`data-select-service="${service.id}"`)) fail(`services.html: missing guided-booking action for ${service.id}`);
      if (!html.includes(`id="${service.id}"`)) fail(`services.html: missing service section ${service.id}`);
    }
  }
  if (file === "contact.html") {
    for (const step of [1, 2, 3]) {
      if (!html.includes(`data-booking-step="${step}"`) || !html.includes(`data-progress-step="${step}"`)) fail(`contact.html: guided booking step ${step} is incomplete`);
    }
    for (const service of config.services || []) {
      if (!html.includes(`name="serviceId" value="${service.id}"`)) fail(`contact.html: missing guided service option ${service.id}`);
    }
  }

  const imgTags = html.match(/<img\b[^>]*>/g) || [];
  for (const img of imgTags) {
    if (!/\balt="[^"]+"/.test(img)) fail(`${file}: image missing meaningful alt: ${img.slice(0, 90)}…`);
    if (!/\bwidth="\d+"/.test(img) || !/\bheight="\d+"/.test(img)) fail(`${file}: image missing width/height: ${img.slice(0, 90)}…`);
  }

  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const schemaMatch of schemas) {
    let schema;
    try { schema = JSON.parse(schemaMatch[1]); }
    catch (error) { fail(`${file}: invalid JSON-LD — ${error.message}`); continue; }
    const nodes = Array.isArray(schema["@graph"]) ? schema["@graph"] : [schema];
    const business = nodes.find((node) => node["@type"] === "BeautySalon");
    if (business && corePages.includes(file)) {
      for (const key of ["name", "address", "telephone", "hasMap", "openingHoursSpecification"]) {
        if (!business[key]) fail(`${file}: BeautySalon schema missing ${key}`);
      }
      if (!business.openingHoursSpecification[0] || business.openingHoursSpecification[0].closes !== config.hours.closes) fail(`${file}: schema closing time differs from config.js`);
      if (business.telephone !== config.phone) fail(`${file}: schema phone differs from config.js`);
      if (business.name !== config.businessName) fail(`${file}: schema name differs from config.js`);
    }
  }

  // Check every local href/src and every srcset candidate.
  const references = [];
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) references.push(match[1]);
  for (const match of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const candidate of match[1].split(",")) references.push(candidate.trim().split(/\s+/)[0]);
  }
  for (const reference of references) {
    if (/^(?:https?:|tel:|mailto:|data:|javascript:)/i.test(reference)) continue;
    if (reference.startsWith("#")) {
      const id = decodeURIComponent(reference.slice(1));
      if (id && !ids.has(id)) fail(`${file}: broken same-page anchor ${reference}`);
      continue;
    }
    const target = localTarget(file, reference);
    if (!fs.existsSync(path.join(root, target))) {
      fail(`${file}: missing local file ${reference} -> ${target}`);
      continue;
    }
    const hash = reference.includes("#") ? reference.split("#")[1] : "";
    if (hash && target.endsWith(".html")) {
      const targetHtml = documents.get(target) || (fs.existsSync(path.join(root, target)) ? read(target) : "");
      if (!new RegExp(`\\sid="${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(targetHtml)) {
        fail(`${file}: target #${hash} does not exist in ${target}`);
      }
    }
  }
}

// JavaScript syntax and analytics safety.
for (const jsFile of ["assets/js/config.js", "assets/js/main.js"]) {
  try { new vm.Script(read(jsFile), { filename: jsFile }); }
  catch (error) { fail(`${jsFile}: JavaScript syntax error — ${error.message}`); }
}
if (config.analyticsId && (!/^G-[A-Z0-9]{6,}$/i.test(config.analyticsId) || /X{4,}/.test(config.analyticsId))) {
  fail("config.js: analyticsId is neither empty nor a valid GA4 ID");
}
if (!Array.isArray(config.services) || config.services.length === 0) fail("config.js: services must be a non-empty array");
const serviceIds = new Set();
for (const service of config.services || []) {
  if (!service.id || !service.name) fail("config.js: every service needs id and name");
  if (serviceIds.has(service.id)) fail(`config.js: duplicate service id ${service.id}`);
  serviceIds.add(service.id);
  if (service.price !== null && (!Number.isFinite(Number(service.price)) || Number(service.price) < 0)) fail(`config.js: invalid price for ${service.id}`);
  if (!["fixed", "starting"].includes(service.priceMode)) fail(`config.js: invalid priceMode for ${service.id}`);
}
if (!/^\d{10,15}$/.test(config.whatsappNumber)) fail("config.js: whatsappNumber must be country code + digits only");
if (config.whatsappNumber !== "919100527275") {
  console.log(`Note: WhatsApp is now configured to ${config.whatsappNumber} (test number changed).`);
}

const sitemap = read("sitemap.xml");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (sitemapUrls.length !== corePages.length) fail(`sitemap.xml: expected ${corePages.length} URLs, found ${sitemapUrls.length}`);
for (const file of corePages) {
  const expected = file === "index.html" ? `${config.siteUrl.replace(/\/$/, "")}/` : `${config.siteUrl.replace(/\/$/, "")}/${file}`;
  if (!sitemapUrls.includes(expected)) fail(`sitemap.xml: missing ${expected}`);
}
if (!read("robots.txt").includes(`Sitemap: ${config.siteUrl.replace(/\/$/, "")}/sitemap.xml`)) {
  fail("robots.txt: sitemap URL differs from config.siteUrl");
}
if (!fs.existsSync(path.join(root, "assets/fonts/noto-sans-telugu.woff2"))) fail("Missing self-hosted Telugu fallback font");
JSON.parse(read("site.webmanifest"));
JSON.parse(read("vercel.json"));

if (errors.length) {
  console.error(`\nSite validation failed (${errors.length} issue${errors.length === 1 ? "" : "s"}):\n`);
  errors.forEach((error) => console.error(`  ✗ ${error}`));
  process.exit(1);
}
console.log(`✓ ${pages.length} HTML pages checked`);
console.log(`✓ ${titles.size} unique titles and ${descriptions.size} unique meta descriptions`);
console.log("✓ Local links, anchors, images, JSON-LD, sitemap, robots and manifest verified");
console.log(`✓ ${(config.services || []).length}-service price menu and 3-step guided booking verified`);
console.log(`✓ WhatsApp test target: +${config.whatsappNumber}`);
console.log(`✓ Analytics: ${config.analyticsId || "safe no-op until GA4 ID is configured"}`);
