import { getServices } from "../[lang]/services/_content/registry";
import { getDictionaryFor, getLang } from "../lib/i18n/get-dictionary";
import SiteNavClient from "./site-nav-client";

export default async function SiteNav() {
  const lang = await getLang();
  const { nav } = await getDictionaryFor(lang);
  const services = getServices(lang).map(({ slug, name, category }) => ({ slug, name, category }));

  return (
    <SiteNavClient
      t={nav}
      tattooServices={services.filter((service) => service.category === "tattoo")}
      piercingServices={services.filter((service) => service.category === "piercing")}
    />
  );
}
