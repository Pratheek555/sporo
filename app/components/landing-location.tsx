import { getDictionary } from "../lib/i18n/get-dictionary";
import { format } from "../lib/i18n/text";
import { site } from "../lib/site";
import DeferredMap from "./deferred-map";

export default async function LandingLocation() {
  const { location: t } = await getDictionary();

  return (
    <section id="visit" className="landing-location" aria-labelledby="landing-location-title">
      <div className="landing-location-heading">
        <span>{t.label}</span>
        <h2 id="landing-location-title">White Town / Puducherry</h2>
        <p className="landing-location-name">{site.name}</p>
        <p>{site.address}</p>
        <div className="landing-location-links">
          <a href={site.phoneHref} aria-label={format(t.callAria, { name: site.name, phone: site.phone })}>
            {site.phone} <i aria-hidden="true">{t.call}</i>
          </a>
          <a href={site.directionsUrl} target="_blank" rel="noreferrer">
            {t.maps} <i aria-hidden="true">↗</i>
          </a>
        </div>
      </div>

      <DeferredMap src={`${site.directionsUrl}&output=embed`} title={t.mapTitle} />
    </section>
  );
}
