import AreaDirectory from "../../components/area-directory";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingFooter from "../../components/landing-footer";
import ServiceDirectory from "../../components/service-directory";
import SiteNav from "../../components/site-nav";
import { isLocale, localeMeta, localePath, pageAlternates } from "../../lib/i18n/config";
import { getDictionaryFor } from "../../lib/i18n/get-dictionary";
import { format } from "../../lib/i18n/text";
import { jsonLdScript, site, webPageJsonLd } from "../../lib/site";
import { getServiceGroups, serviceHref } from "./_content/registry";
import VisitBlock, { whatsappLink } from "./_lib/visit-block";
import { renderInline } from "./_lib/markdown";
import styles from "./services.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const { meta } = (await getDictionaryFor(lang)).services;
  const path = localePath(lang, "/services");
  return {
    title: { absolute: meta.title },
    description: meta.description,
    keywords: meta.keywords,
    alternates: pageAlternates(lang, "/services"),
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: path,
      siteName: site.name,
      locale: localeMeta[lang].openGraph,
      type: "website",
      images: [{ url: "/media/studio-gallery/studio-gallery-2.png", width: 960, height: 1280, alt: meta.ogAlt }],
    },
  };
}

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dictionary = await getDictionaryFor(lang);
  const d = dictionary.services;
  const hub = d.hub;

  const { tattoo: tattooServices, piercing: piercingServices } = getServiceGroups(lang);
  const services = [...tattooServices, ...piercingServices];

  const url = `${site.url}${localePath(lang, "/services")}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...webPageJsonLd({
        type: "CollectionPage",
        url,
        name: d.meta.title,
        description: d.meta.description,
        lang,
        mainEntity: `${url}#service-directory`,
        crumbs: { home: d.home, trail: [[dictionary.nav.services, url]] },
      }),
      {
        "@type": "ItemList",
        "@id": `${url}#service-directory`,
        numberOfItems: services.length,
        itemListElement: services.map((service, index) => {
          const itemUrl = `${site.url}${localePath(lang, serviceHref(service.slug))}`;
          return {
            "@type": "ListItem",
            position: index + 1,
            item: { "@id": `${itemUrl}#webpage`, name: service.name, url: itemUrl },
          };
        }),
      },
    ],
  };

  return (
    <div className={styles.page}>
      <SiteNav />

      <main className={styles.main}>
        <header className={styles.hero}>
          <nav className={styles.breadcrumb} aria-label={d.breadcrumbLabel}>
            <ol>
              <li><Link href={localePath(lang, "/")}>{d.home}</Link></li>
              <li aria-current="page">{dictionary.nav.services}</li>
            </ol>
            <span>{d.place}</span>
          </nav>

          <div className={styles.heroArt} aria-hidden="true">
            <Image src="/media/hero-art.avif" alt="" fill unoptimized preload />
          </div>

          <div className={styles.heroCopy}>
            <p className={styles.script}>{hub.script}</p>
            <h1>{hub.h1[0]}<span>{hub.h1[1]}</span></h1>
            <p className={styles.lede}>{hub.lede}</p>
            <div className={styles.heroActions}>
              <a className={styles.buttonInk} href={whatsappLink(dictionary.whatsapp)} target="_blank" rel="noreferrer">
                {hub.consultation} <span aria-hidden="true">↗</span>
              </a>
              <a className={styles.buttonLine} href="#service-directory">
                {hub.browse} <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <dl className={styles.facts}>
            <div><dt>{hub.facts[0].label}</dt><dd>{format(hub.facts[0].value, { n: tattooServices.length })}</dd></div>
            <div><dt>{hub.facts[1].label}</dt><dd>{format(hub.facts[1].value, { n: piercingServices.length })}</dd></div>
            <div><dt>{hub.facts[2].label}</dt><dd>{hub.facts[2].value}</dd></div>
            <div><dt>{hub.facts[3].label}</dt><dd>{hub.facts[3].value}</dd></div>
          </dl>
        </header>

        <section className={styles.hubIntro} aria-label={hub.introLabel}>
          {hub.intro.map((column, columnIndex) => (
            <div key={columnIndex}>
              {column.map((paragraph, index) => (
                <p key={index}>{renderInline(paragraph, `intro-${columnIndex}-${index}`, lang)}</p>
              ))}
            </div>
          ))}
        </section>

        <section className={styles.hubSteps} aria-labelledby="how-it-works-title">
          <div className={styles.sectionLabel}>
            <h2 id="how-it-works-title">{hub.stepsHeading[0]}<span>{hub.stepsHeading[1]}</span></h2>
            <span>{hub.stepsLabel}</span>
          </div>
          <ol>
            {hub.steps.map((step, index) => (
              <li key={step.title}>
                <small>{String(index + 1).padStart(2, "0")} /</small>
                <strong>{step.title}</strong>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <AreaDirectory lang={lang} />
        <VisitBlock />
        <ServiceDirectory lang={lang} showDescriptions />
      </main>

      <LandingFooter showDirectory={false} />

      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
    </div>
  );
}
