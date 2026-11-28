import { getDictionaryFor, getLang } from "../lib/i18n/get-dictionary";
import SiteNavClient from "./site-nav-client";

export default async function SiteNav() {
  const lang = await getLang();
  const { nav } = await getDictionaryFor(lang);
  return <SiteNavClient t={nav} />;
}
