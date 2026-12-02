import { site } from "../../../lib/site";
import { format } from "../../../lib/i18n/text";
import type { ServiceArticle } from "./types";

const details = { studioAddress: site.address, studioDirections: site.directionsUrl };

export function withStudioDetails<T extends ServiceArticle>(page: T) {
  return {
    ...page,
    lede: format(page.lede, details),
    body: format(page.body, details),
    facts: page.facts.map((fact) => ({ ...fact, value: format(fact.value, details) })),
    faqs: page.faqs.map((faq) => ({ ...faq, a: format(faq.a, details) })),
    seo: { ...page.seo, imageAltIdeas: page.seo.imageAltIdeas.map((alt) => format(alt, details)) },
  };
}
