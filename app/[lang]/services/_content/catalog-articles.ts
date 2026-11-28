import type { Locale } from "../../../lib/i18n/config";
import { catalog } from "./catalog";
import type { ServiceArticle } from "./types";

export function catalogArticles(lang: Locale): ServiceArticle[] {
  const french = lang === "fr";

  return catalog.map(({ entry, category }) => {
    const [slug, related, en, fr] = entry;
    const [name, description, planning] = french ? fr : en;
    const contact = french ? "contacter le studio" : "contact the studio";
    const heading = french ? "Préparer votre demande" : "Plan your enquiry";
    const topic = category === "tattoo"
      ? (french ? "Tatouage" : "Tattoo")
      : "Piercing";
    const localName = name.includes("White Town") ? name : `${name} ${french ? "à" : "in"} Pondicherry`;

    return {
      slug,
      strategy: localName,
      seo: {
        title: `${localName} | Spiritual Tattoo`,
        description,
        keywords: [name, localName],
        imageAltIdeas: [],
      },
      h1: { lead: name },
      kicker: "White Town · Pondicherry",
      lede: description,
      facts: [
        { label: french ? "Catégorie" : "Category", value: topic },
        { label: french ? "Quartier" : "Location", value: "White Town" },
      ],
      body: `## ${heading}\n\n${planning}`,
      faqs: [{
        q: french ? "Comment vérifier les disponibilités ?" : "How do I check availability?",
        a: french
          ? `Vous pouvez [${contact}](/contact) avec votre projet et vos dates. L’équipe vous indiquera les options et les prochaines étapes.`
          : `You can [${contact}](/contact) with your idea and dates. The team can confirm the available options and next steps.`,
      }],
      related: [related],
    };
  });
}
