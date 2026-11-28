import Link from "next/link";
import { getServiceGroups, serviceHref } from "../[lang]/services/_content/registry";
import { localePath, type Locale } from "../lib/i18n/config";
import styles from "./service-directory.module.css";

export default function ServiceDirectory({ lang, showDescriptions = false }: {
  lang: Locale;
  showDescriptions?: boolean;
}) {
  const french = lang === "fr";
  const services = getServiceGroups(lang);
  const groups = [
    { category: "tattoo", id: "tattoos", title: french ? "Tatouages" : "Tattoo services" },
    { category: "piercing", id: "piercings", title: french ? "Piercings" : "Piercing services" },
  ] as const;

  return (
    <section id="service-directory" className={styles.directory} aria-labelledby="service-directory-title">
      <div className={styles.inner}>
        <header className={styles.heading}>
          <h2 id="service-directory-title">{french ? "Tous les services" : "Explore our services"}</h2>
        </header>
        {groups.map(({ category, id, title }) => {
          const items = services[category];
          return (
            <details key={id} className={styles.group}>
              <summary>
                <span>{title}</span>
                <span className={styles.count}>{items.length}</span>
                <i aria-hidden="true" />
              </summary>
              <ul id={id} className={styles.links}>
                {items.map(({ slug, name, aliases, blurb }) => (
                  <li key={slug}>
                    <Link href={localePath(lang, serviceHref(slug))} prefetch={false}>
                      <span>{name}</span>
                      <i aria-hidden="true">↗</i>
                      {showDescriptions && <small>{blurb}</small>}
                      {aliases && !french && <small>{aliases}</small>}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </section>
  );
}
