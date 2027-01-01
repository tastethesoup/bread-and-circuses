#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "_site");
const failures = [];

function fail(message) {
  failures.push(message);
}

function mustExist(rel) {
  if (!existsSync(path.join(site, rel))) fail(`missing ${rel}`);
}

mustExist("curriculum/index.html");
mustExist("curriculum/module-01-apollo-athene/index.html");
mustExist("curriculum/module-02-off-balance-sheet-ai-credit/index.html");
mustExist("curriculum/module-04-unitranche-direct-lending/index.html");
mustExist("assets/js/module-01-bridge.js");
mustExist("assets/js/module-02-spv.js");
mustExist("assets/js/module-04-aal.js");
mustExist("assets/css/curriculum.css");

const index = readFileSync(path.join(site, "curriculum/index.html"), "utf8");
const m01 = readFileSync(path.join(site, "curriculum/module-01-apollo-athene/index.html"), "utf8");
const m02 = readFileSync(path.join(site, "curriculum/module-02-off-balance-sheet-ai-credit/index.html"), "utf8");
const m04 = readFileSync(path.join(site, "curriculum/module-04-unitranche-direct-lending/index.html"), "utf8");

if (
  !index.includes("/curriculum/module-01-apollo-athene/") ||
  !index.includes("/curriculum/module-02-off-balance-sheet-ai-credit/") ||
  !index.includes("/curriculum/module-04-unitranche-direct-lending/")
) {
  fail("curriculum index is missing a module link");
}

const m02Index = index.indexOf("/curriculum/module-02-off-balance-sheet-ai-credit/");
const m01Index = index.indexOf("/curriculum/module-01-apollo-athene/");
const m04Index = index.indexOf("/curriculum/module-04-unitranche-direct-lending/");
if (!(m01Index < m02Index && m02Index < m04Index)) {
  fail("curriculum index is not in numerical order: Module 1, Module 2, Module 4");
}

const m01Urls = [
  "https://www.sec.gov/Archives/edgar/data/1527469/000152746926000085/ahl-20260930.htm",
  "https://www.sec.gov/Archives/edgar/data/1527469/000152746926000087/athq32026financialsuppleme.htm",
  "https://www.sec.gov/Archives/edgar/data/1527469/000152746926000013/ahl-20251231.htm",
  "https://www.sec.gov/Archives/edgar/data/1527469/000152746926000010/athq42025financialsuppleme.htm",
  "https://www.sec.gov/Archives/edgar/data/1858681/000185868126000013/apo-20251231.htm",
  "https://www.sec.gov/Archives/edgar/data/1858681/000185868126000067/apo-20260930.htm",
  "https://www.sec.gov/Archives/edgar/data/1858681/000185868126000063/erex9913q2026.htm",
  "https://www.sec.gov/Archives/edgar/data/1858681/000185868126000063/agmearningsrelease3q2026.htm",
  "https://www.sec.gov/Archives/edgar/data/1527469/000152746926000007/ath_agmearningsrelease4q.htm",
  "https://www.sec.gov/Archives/edgar/data/1527469/000119312526338262/d96020d424b2.htm",
  "https://ise-prodnr-eu-west-1-data-integration.s3-eu-west-1.amazonaws.com/202605/1d81ebfc-b6dc-4c13-825f-e956a4616ea4.pdf",
  "https://ise-prodnr-eu-west-1-data-integration.s3-eu-west-1.amazonaws.com/202601/aa0f305c-e9dd-4058-bf9a-99353991aa10.pdf",
  "https://ise-prodnr-eu-west-1-data-integration.s3-eu-west-1.amazonaws.com/202601/9682e6ff-e6ca-4984-9bf5-b19114b28e11.pdf",
  "https://d1io3yog0oux5.cloudfront.net/_c49efb043a679571dfd78c779548b970/athene/db/2271/22576/pdf/Q3_2026_Fixed_Income_Investor_Presentation_FINAL.pdf",
  "https://d1io3yog0oux5.cloudfront.net/_c49efb043a679571dfd78c779548b970/athene/db/2271/22559/pdf/Athene+Corporate+Structure+Overview_2026_FINAL.pdf",
  "https://d1io3yog0oux5.cloudfront.net/_c49efb043a679571dfd78c779548b970/athene/db/2271/22536/pdf/Athene+Asset+Compendium+-+May+2026.pdf",
  "https://d1io3yog0oux5.cloudfront.net/_c49efb043a679571dfd78c779548b970/athene/db/2271/22537/pdf/Affiliated++Related+Party+Assets+-+May+2026.pdf",
  "https://d1io3yog0oux5.cloudfront.net/_c49efb043a679571dfd78c779548b970/athene/db/2271/22571/pdf/2026+Asset+Risk+Stress+Considerations+Presentation_FINAL.pdf",
  "https://www.athene.com/binaries/content/assets/bermuda/about/financials/2025/athene-bermuda-sub-group---2025-financial-condition-report.pdf",
  "https://d1io3yog0oux5.cloudfront.net/_02308dc2474887b5c482141802f77e11/athene/db/2408/22163/agency_report/Fitch+Athene+Holding+Ltd.+Aug+2026.pdf",
  "https://content.naic.org/sites/default/files/capital-markets-fabn-primer.pdf",
  "https://content.naic.org/sites/default/files/inline-files/FABN%20Blanks%20proposal%20memo.pdf",
  "https://content.naic.org/sites/default/files/inline-files/Proposal%202025-22-IRE%20Final.pdf",
  "https://actuary.org/wp-content/uploads/2026/10/life-report-CLOModelDoc.pdf",
  "https://media.milliman.com/v1/media/edge/images/millimaninc5660-milliman6442-prod27d5-0001/media/Milliman/PDFs/2021-Articles/11-18-21-RBC_C1_factors.pdf",
  "https://www.dlapiper.com/en/insights/publications/2026/12/naic-2026-year-in-review-and-2027-preview",
  "https://www.federalreserve.gov/publications/2026-may-financial-stability-report-funding-risks.htm",
  "https://www.imf.org/en/publications/gfsr/issues/2026/10/13/global-financial-stability-report-october-2026",
  "https://content.naic.org/sites/default/files/inline-files/2025-008.01%20PP_Manual_PLR_Update_30-day_Grace.pdf",
];

const m04Urls = [
  "https://www.sec.gov/Archives/edgar/data/1287750/000128775026000006/arcc-20251231.htm",
  "https://www.sec.gov/Archives/edgar/data/1655888/000165588826000010/obdc-20251231.htm",
  "https://www.sec.gov/Archives/edgar/data/1803498/000180349826000014/bcred-20251231.htm",
  "https://www.sec.gov/Archives/edgar/data/1837532/000119312526102386/ck0001837532-20251231.htm",
  "https://www.sec.gov/Archives/edgar/data/1670349/000119312522066344/d317077dex103.htm",
  "https://www.sec.gov/Archives/edgar/data/1737927/000110465924068499/tm2416367d1_ex10-5.htm",
  "https://www.sec.gov/Archives/edgar/data/1752474/000156459021004694/kld-ex101_6.htm",
  "https://www.gibsondunn.com/wp-content/uploads/2018/11/Wise-Galil-Unitranche-Agreements-Among-Lenders-Bloomberg-Law-11-20-2018.pdf",
  "https://assets.ctfassets.net/t0ydv1wnf2mi/DYhDkl94gWQZTwzqYzCha/c4f7e249ab1c8bf32f176730f6d957e8/radioshackarticle-062515.pdf",
  "https://sbli-inc.org/archive/2016/documents/Unitranche_AALs_and_other_Creditor_Creations.pdf",
  "https://www.davispolk.com/print/pdf/node/98122",
  "https://www.law.cornell.edu/uscode/text/11/510",
  "https://www.proskauer.com/insights/get-pdf/26893",
  "https://www.proskauer.com/report/proskauers-private-credit-default-index-reveals-rate-of-241-for-q3-2026",
  "https://www.prnewswire.com/news-releases/private-credit-performance-proves-resilient-in-cliffwater-direct-lending-index-data-302954789.html",
  "https://your.fitch.group/rs/732-CKH-767/images/U.S.-CLO-Indenture-Features-Explained_Fitch_10238311.pdf",
  "https://www.dechert.com/knowledge/onpoint/2026/12/liability-management-exercises--the-rise-of-inclusionary-lmes.html",
  "https://octus.com/resources/articles/fifth-circuit-reverses-jones-serta-open-market-purchase-and-indemnity-decisions/",
  "https://theleadpc.com/kbra-dld-default-indices/",
  "https://alternativecreditinvestor.com/2026/12/17/us-private-credit-default-rate-dips-below-six-per-cent/",
  "https://kadenwoodcapital.com/perspectives/the-private-loan-premium-widened",
  "https://www.morningstar.com/financial-advisors/hidden-risk-senior-secured-loans",
  "https://alpha-maven.com/story/private-credit/taking-the-credit-twas-cov-lite-before-christmas-9fin",
  "https://alpha-maven.com/story/private-credit/2026-year-end-review-private-credit-continues-to-keep-restructurings-out-of-court-legal-500",
];

const m02Sources = JSON.parse(readFileSync(path.join(root, "src/_data/curriculum/module-02-sources.json"), "utf8"));
const m02Urls = m02Sources.sources.flatMap((source) => source.links.map((link) => link.url));

let m01Found = 0;
for (const url of m01Urls) {
  if (m01.includes(url)) m01Found += 1;
  else fail(`Module 1 HTML missing URL ${url}`);
}

let m02Found = 0;
for (const url of m02Urls) {
  if (m02.includes(url)) m02Found += 1;
  else fail(`Module 2 HTML missing URL ${url}`);
}

let m04Found = 0;
for (const url of m04Urls) {
  if (m04.includes(url)) m04Found += 1;
  else fail(`Module 4 HTML missing URL ${url}`);
}

for (const [label, html] of [
  ["index", index],
  ["module 1", m01],
  ["module 2", m02],
  ["module 4", m04],
]) {
  if (html.includes("\u2014") || html.includes("&mdash;") || html.includes("\u2013") || html.includes("&ndash;")) {
    fail(`${label} contains an em dash or en dash`);
  }
}

for (const token of [
  "module-01-ch01.mp4",
  "module-01-ch02.mp4",
  "module-01-ch03.mp4",
  "module-01-ch04.mp4",
  "spread-calc",
  "desk-brief",
  "Card 1.1",
  "Card 4.3",
]) {
  if (!m01.includes(token)) fail(`Module 1 HTML missing ${token}`);
}

for (const token of [
  "module-02-ch01.mp4",
  "module-02-ch02.mp4",
  "module-02-ch03.mp4",
  "module-02-ch04.mp4",
  "spv-calculator",
  "desk-brief",
  "Problem 1",
  "Problem 5",
]) {
  if (!m02.includes(token)) fail(`Module 2 HTML missing ${token}`);
}

for (const token of [
  "module-04-ch01.mp4",
  "module-04-ch02.mp4",
  "module-04-ch03.mp4",
  "module-04-ch04.mp4",
  "aal-calculator",
  "U.S. Well Services",
  "Canopy Growth",
  "desk-brief",
]) {
  if (!m04.includes(token)) fail(`Module 4 HTML missing ${token}`);
}

const bridge = await import(pathToFileURL(path.join(root, "src/assets/js/module-01-bridge.js")).href);
let m01Pass = 0;
for (const vector of bridge.TEST_VECTORS) {
  const got = bridge.runVector(vector);
  const keys = ["nis", "net", "sreAnnual", "roe", "ticketAnnual", "breakEvenCof"];
  const ok = keys.every((key) => Math.abs(got[key] - vector[key]) <= 0.011);
  if (ok) m01Pass += 1;
  else fail(`Module 1 Case ${vector.id} mismatch: ${JSON.stringify(got)} vs ${JSON.stringify(vector)}`);
}

const spv = await import(pathToFileURL(path.join(root, "src/assets/js/module-02-spv.js")).href);
let m02Pass = 0;
const m02Keys = [
  "debt0",
  "annual_debt_service",
  "balance_t",
  "gpu_value_t",
  "ltv_t",
  "dscr_contract",
  "spread_gap_bp",
  "annual_interest_saving_yr1",
  "stressed_proceeds",
  "rvg_payment",
  "lender_recovery",
  "lender_loss",
  "recovery_rate",
  "offtake_gap_years",
  "balance_at_offtake_end",
];
for (const vector of spv.TEST_VECTORS) {
  const got = spv.runVector(vector);
  let ok = true;
  for (const key of m02Keys) {
    const expected = vector[key];
    const actual = got[key];
    if (expected === null) {
      if (actual !== null) ok = false;
      continue;
    }
    if (actual === null || Math.abs(actual - expected) > 0.011) ok = false;
  }
  if (ok) m02Pass += 1;
  else fail(`Module 2 vector ${vector.id} mismatch: ${JSON.stringify(got)}`);
}

const aal = await import(pathToFileURL(path.join(root, "src/assets/js/module-04-aal.js")).href);
let m04Pass = 0;
for (const vector of aal.TEST_VECTORS) {
  const got = aal.runVector(vector);
  const checks = [
    ["l", vector.l],
    ["skim", vector.skim],
    ["FO", vector.FO],
    ["foPct", vector.foPct],
    ["LO", vector.LO],
    ["loPct", vector.loPct],
    ["transfer", vector.transfer],
  ];
  let ok = checks.every(([key, expected]) => Math.abs(got[key] - expected) <= 0.011);
  if (vector.years === null) ok = ok && got.years == null;
  else if (vector.years === "hidden") ok = ok && vector.f > vector.b;
  else ok = ok && Math.abs(got.years - vector.years) <= 0.011;
  if (vector.remainder != null) ok = ok && Math.abs(got.remainder - vector.remainder) <= 0.011;
  if (ok) m04Pass += 1;
  else fail(`Module 4 vector ${vector.id} mismatch: ${JSON.stringify(got)}`);
}

const homepageFonts = ["Instrument Serif", "Newsreader", "Courier Prime"];
const homepageFontLinks = ["Instrument+Serif", "Newsreader", "Courier+Prime"];
const homepagePalette = ["#f7f4ec", "#e6e1d4", "#1b1914"];
const bannedFontRes = [
  /family=Inter(?:[:&"'\s>]|$)/i,
  /family=IBM\+Plex/i,
  /@import[^;{]*(?:\bInter\b|IBM[ +]Plex)/i,
  /font-family\s*=\s*["'][^"']*\bInter\b/i,
  /font-family\s*=\s*["'][^"']*IBM\s*Plex/i,
  /font-family\s*:\s*[^;{}]*\bInter\b/i,
  /font-family\s*:\s*[^;{}]*IBM\s*Plex/i,
  /(?:^|[^\w-])font\s*:\s*[^;{}]*\bInter\b/i,
  /(?:^|[^\w-])font\s*:\s*[^;{}]*IBM\s*Plex/i,
  /--font-[\w-]+\s*:\s*[^;{}]*\bInter\b/i,
  /--font-[\w-]+\s*:\s*[^;{}]*IBM\s*Plex/i,
];

function sitePathFromHref(href) {
  const clean = String(href || "").split("?")[0].split("#")[0];
  if (!clean || /^https?:\/\//i.test(clean) || clean.startsWith("//")) return null;
  return clean.replace(/^\//, "");
}

function linkedStylesheets(html) {
  const hrefs = [];
  const re = /<link\b[^>]*>/gi;
  let match;
  while ((match = re.exec(html))) {
    const tag = match[0];
    if (!/rel\s*=\s*["'][^"']*stylesheet/i.test(tag)) continue;
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (href) hrefs.push(href[1]);
  }
  return hrefs;
}

function bannedFontHit(text) {
  return bannedFontRes.find((re) => re.test(text));
}

function rootTokenBlock(css) {
  const match = css.match(/:root\s*\{([\s\S]*?)\}/);
  return match ? match[1] : "";
}

const curriculumHtmlPages = [
  ["index", index],
  ["module 1", m01],
  ["module 2", m02],
  ["module 4", m04],
];

const curriculumCssHrefs = new Set();

for (const [label, html] of curriculumHtmlPages) {
  for (const token of homepageFontLinks) {
    if (!html.includes(token)) fail(`${label} HTML missing homepage font ${token}`);
  }
  if (bannedFontHit(html)) {
    fail(`${label} HTML loads Inter or IBM Plex`);
  }
  const sheets = linkedStylesheets(html);
  if (!sheets.length) fail(`${label} HTML loads no stylesheet`);
  for (const href of sheets) {
    if (/fonts\.googleapis\.com/i.test(href) && bannedFontHit(href)) {
      fail(`${label} font link loads Inter or IBM Plex`);
    }
    const rel = sitePathFromHref(href);
    if (rel) curriculumCssHrefs.add(rel);
  }
}

if (![...curriculumCssHrefs].some((rel) => rel.endsWith("curriculum.css"))) {
  fail("curriculum pages do not load curriculum.css");
}

for (const rel of curriculumCssHrefs) {
  const cssPath = path.join(site, rel);
  if (!existsSync(cssPath)) {
    fail(`missing curriculum stylesheet ${rel}`);
    continue;
  }
  const css = readFileSync(cssPath, "utf8");
  if (bannedFontHit(css)) fail(`${rel} loads Inter or IBM Plex`);
  for (const font of homepageFonts) {
    if (!css.includes(font)) fail(`${rel} missing homepage font ${font}`);
  }
  if (rel.endsWith("curriculum.css")) {
    const tokens = rootTokenBlock(css);
    if (!tokens) fail(`${rel} is missing a :root token block`);
    const tokenText = tokens.toLowerCase();
    for (const hex of homepagePalette) {
      if (!tokenText.includes(hex)) {
        fail(`${rel} tokens dropped homepage palette ${hex}`);
      }
    }
    for (const font of homepageFonts) {
      if (!tokens.includes(font)) fail(`${rel} tokens missing homepage font ${font}`);
    }
    if (/\bInter\b/i.test(tokens) || /IBM\s*Plex/i.test(tokens)) {
      fail(`${rel} tokens load Inter or IBM Plex`);
    }
  }
}

if (failures.length) {
  console.error(failures.map((item) => `x ${item}`).join("\n"));
  process.exit(1);
}

console.log(`Curriculum checks passed. Module 1 URLs ${m01Found}/${m01Urls.length}. Module 2 URLs ${m02Found}/${m02Urls.length}. Module 4 URLs ${m04Found}/${m04Urls.length}. Module 1 vectors ${m01Pass}/10. Module 2 vectors ${m02Pass}/11. Module 4 vectors ${m04Pass}/9. Style check passed.`);
