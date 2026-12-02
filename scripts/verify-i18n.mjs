import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const load = createRequire(import.meta.url);
load.extensions[".ts"] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText, filename);
const root = process.cwd();
const read = (file) => load(path.join(root, file));
const { articles } = read("app/[lang]/services/_content/articles/index.ts");
const { articlesFr } = read("app/[lang]/services/_content/articles-fr/index.ts");
const { areas } = read("app/[lang]/tattoo-shop-near/_content/areas/index.ts");
const { areasFr } = read("app/[lang]/tattoo-shop-near/_content/areas-fr/index.ts");
const { services, getServices, getServiceGroups } = read("app/[lang]/services/_content/registry.ts");
const { businessId, founderId, jsonLdScript, site } = read("app/lib/site.ts");
const { localePath, splitLocale, switchLocalePath } = read("app/lib/i18n/config.ts");
const { frenchTypography } = read("app/lib/i18n/text.ts");
const english = read("app/lib/i18n/dictionaries/en.ts").default;
const french = read("app/lib/i18n/dictionaries/fr.ts").default;
function checkShape(en, fr, key) {
  assert.equal(typeof fr, typeof en, `${key}: matching value type`);
  if (Array.isArray(en)) {
    assert.equal(fr.length, en.length, `${key}: matching item count`);
    en.forEach((value, i) => checkShape(value, fr[i], `${key}.${i}`));
  } else if (en && typeof en === "object") {
    assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort(), `${key}: matching keys`);
    for (const name of Object.keys(en)) checkShape(en[name], fr[name], `${key}.${name}`);
  } else if (typeof en === "string") {
    assert(fr.trim(), `${key}: nonempty French text`);
    assert.deepEqual(fr.match(/\{\w+\}/g)?.sort(), en.match(/\{\w+\}/g)?.sort(), `${key}: format placeholders`);
  }
}
checkShape(english, french, "dictionary");
const destinations = (body) => [...body.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((match) => match[1]).sort();
for (const [originals, translations, prefix] of [[articles, articlesFr, "/services"], [areas, areasFr, "/tattoo-shop-near"]]) {
  assert.deepEqual(Object.keys(translations).sort(), Object.keys(originals).sort(), `${prefix}: complete translations`);
  for (const [slug, original] of Object.entries(originals)) {
    const translated = translations[slug];
    checkShape(original, translated, slug);
    assert.equal(translated.slug, slug);
    assert.deepEqual(translated.related, original.related, `${slug}: related service IDs preserved`);
    assert.deepEqual(destinations(translated.body), destinations(original.body), `${slug}: link and image destinations preserved`);
    assert.equal((translated.body.match(/^#{2,3} /gm) ?? []).length, (original.body.match(/^#{2,3} /gm) ?? []).length, `${slug}: headings preserved`);
    const tableRows = (body) => body.split("\n").filter((line) => line.startsWith("|")).map((line) => line.split("|").length);
    assert.deepEqual(tableRows(translated.body), tableRows(original.body), `${slug}: table rows and columns preserved`);
    assert(!/ZXQ|\u200b/.test(JSON.stringify(translated)), `${slug}: no translation artifacts`);
    assert.notEqual(translated.body, original.body, `${slug}: translated article`);
    const route = `${prefix}/${slug}`;
    assert.equal(switchLocalePath("fr", route), `/fr${route}`);
    assert.equal(switchLocalePath("en", splitLocale(`/fr${route}`).path), route);
  }
}
assert.equal(getServices("fr").length, services.length);
assert.equal(localePath("fr", "/services#faq"), "/fr/services#faq");
assert.equal(localePath("fr", "https://example.com"), "https://example.com");
assert.equal(frenchTypography("Une question ?"), "Une question\u00a0?");
const scriptText = jsonLdScript({ name: "</script>" }).__html;
assert(!scriptText.includes("<"), "JSON-LD escapes HTML tag openers");
assert.equal(JSON.parse(scriptText).name, "</script>");
console.log(`French dictionary, ${services.length} services, ${Object.keys(areas).length} areas, links, headings and locale switching verified.`);

const base = process.argv[2];
if (base) {
  const routes = ["/", "/about-us", "/contact", "/studio", "/services", "/tattoo-shop-near", ...Object.keys(articles).map((slug) => `/services/${slug}`), ...Object.keys(areas).map((slug) => `/tattoo-shop-near/${slug}`)];
  for (const lang of ["en", "fr"]) {
    for (const route of routes) {
      const localized = localePath(lang, route);
      const response = await fetch(new URL(localized, base));
      assert.equal(response.status, 200, `${localized}: HTTP 200`);
      const html = await response.text();
      const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
      assert(markup.includes(site.address), `${localized}: visible studio address`);
      assert(!html.includes("{studioAddress}") && !html.includes("{studioDirections}"), `${localized}: studio details resolved`);
      const nodes = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .flatMap((match) => JSON.parse(match[1])["@graph"]);
      const studio = nodes.find((node) => node["@id"] === businessId && node.address);
      assert.equal([
        studio?.address.streetAddress, studio?.address.addressLocality, studio?.address.postalCode,
      ].join(", "), site.address, `${localized}: business schema address`);
      if (route === "/" || route === "/services") {
        const directory = html.match(/<section id="service-directory"[\s\S]*?<\/section>/)?.[0];
        assert(directory, `${localized}: service directory`);
        for (const { slug } of services) {
          assert(directory.includes(`href="${localePath(lang, `/services/${slug}`)}"`), `${localized}: directory link for ${slug}`);
        }
        const nav = markup.match(/<header class="landing-nav[^"]*">[\s\S]*?<\/header>/)?.[0];
        assert(nav, `${localized}: navigation menu`);
        for (const target of ["/services/tattoos", "/services/piercings", "/services#service-directory"]) {
          assert.equal(nav.split(`href="${localePath(lang, target)}"`).length - 1, 2, `${localized}: desktop and mobile links to ${target}`);
        }
        for (const category of ["tattoos", "piercings"]) {
          assert(directory.includes(`id="${category}"`), `${localized}: directory target for ${category}`);
        }
      }
      assert(html.includes(`<html lang="${lang}"`), `${localized}: document language`);
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
      assert(canonical, `${localized}: canonical metadata`);
      assert.equal(new URL(canonical[1]).pathname, localized, `${localized}: localized canonical`);
      if (route.startsWith("/services")) {
        const url = `${site.url}${localized}`;
        const page = nodes.find((node) => node["@id"] === `${url}#webpage`);
        const trail = nodes.find((node) => node["@id"] === page?.breadcrumb?.["@id"]);
        assert.equal(studio?.["@type"], "TattooParlor", `${localized}: studio type`);
        assert.equal(page?.about?.["@id"], businessId, `${localized}: studio reference`);
        assert.equal(trail?.itemListElement.at(-1)?.item, url, `${localized}: breadcrumb destination`);
        if (["/services", "/services/tattoos", "/services/piercings"].includes(route)) {
          assert.equal(page["@type"], "CollectionPage");
          const list = nodes.find((node) => node["@id"] === page.mainEntity["@id"]);
          const { tattoo, piercing } = getServiceGroups(lang);
          const expected = route === "/services" ? [...tattoo, ...piercing]
            : (route === "/services/tattoos" ? tattoo : piercing).filter(({ slug }) => route !== `/services/${slug}`);
          if (route !== "/services") {
            const section = markup.match(/<section id="category-services"[\s\S]*?<\/section>/)?.[0];
            assert(section, `${localized}: category list in main content`);
            const links = [...section.matchAll(/href="((?:\/fr)?\/services\/[^"]+)"/g)].map((match) => match[1]);
            assert.deepEqual(links, expected.map(({ slug }) => localePath(lang, `/services/${slug}`)));
          }
          assert.equal(list?.["@type"], "ItemList");
          assert.equal(list?.numberOfItems, expected.length);
          assert.deepEqual(list.itemListElement.map(({ item }) => item.url),
            expected.map(({ slug }) => `${site.url}${localePath(lang, `/services/${slug}`)}`));
        } else {
          const service = nodes.find((node) => node["@type"] === "Service");
          const slug = route.split("/").at(-1);
          if (slug === "tattoo-studio" || slug === "tattoo-artist") {
            assert.equal(page.mainEntity["@id"], slug === "tattoo-studio" ? businessId : founderId);
            assert.equal(service, undefined);
          } else if (["maori-tattoos", "permanent-makeup", "tattoo-aftercare", "temporary-tattoos"].includes(slug)) {
            assert.equal(service, undefined);
          } else {
            assert.equal(service?.["@id"], `${site.url}${route}#service`);
            assert.equal(page.mainEntity["@id"], service["@id"]);
            assert.equal(service.provider["@id"], businessId);
            assert.equal(service.url, url);
            assert.equal(service.offers, undefined);
          }
        }
      }
      assert(html.includes('hrefLang="fr"') || html.includes('hreflang="fr"'), `${localized}: French alternate`);
      assert(!html.includes('This article hasn’t been translated yet') && !html.includes('Cet article n’a pas encore été traduit'), `${localized}: no English article fallback`);
    }
  }
  const redirect = await fetch(new URL("/en/contact?from=test", base), { redirect: "manual" });
  assert.equal(redirect.status, 308);
  assert.equal(new URL(redirect.headers.get("location"), base).pathname, "/contact");
  assert.equal(new URL(redirect.headers.get("location"), base).search, "?from=test");
  for (const route of ["/fr/services/unknown-service", "/fr/tattoo-shop-near/unknown-area", "/unknown-page"]) {
    assert.equal((await fetch(new URL(route, base))).status, 404, `${route}: genuine 404`);
  }
  console.log(`All ${routes.length * 2} public pages, localized metadata, English redirects and unknown-route 404s verified over HTTP.`);
}
