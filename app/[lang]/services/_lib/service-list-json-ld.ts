import { localePath, type Locale } from "../../../lib/i18n/config";
import { site } from "../../../lib/site";
import { serviceHref, type ServiceSummary } from "../_content/registry";

export function serviceListJsonLd(lang: Locale, services: readonly ServiceSummary[], id: string) {
  return {
    "@type": "ItemList",
    "@id": id,
    numberOfItems: services.length,
    itemListElement: services.map((service, index) => {
      const itemUrl = `${site.url}${localePath(lang, serviceHref(service.slug))}`;
      return {
        "@type": "ListItem",
        position: index + 1,
        item: { "@id": `${itemUrl}#webpage`, name: service.name, url: itemUrl },
      };
    }),
  };
}
