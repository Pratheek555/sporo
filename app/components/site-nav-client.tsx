"use client";

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, splitLocale } from "../lib/i18n/config";
import type { Dictionary } from "../lib/i18n/dictionaries/en";
import { useLang } from "../lib/i18n/locale-context";
import { format } from "../lib/i18n/text";
import LanguageSwitch from "./language-switch";

const HOVER_OPEN_DELAY = 90;
const HOVER_CLOSE_DELAY = 220;

export type NavService = { slug: string; name: string };
type ServiceCategory = "tattoo" | "piercing";

const serviceHref = (slug: string) => `/services/${slug}`;

function ServiceLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: readonly NavService[];
  pathname: string;
  onNavigate: () => void;
}) {
  const lang = useLang();

  return (
    <ul>
      {items.map((service, index) => {
        const target = localePath(lang, serviceHref(service.slug));
        return (
          <li key={service.slug}>
            <Link
              href={target}
              aria-current={pathname === target ? "page" : undefined}
              onClick={onNavigate}
              prefetch={false}
            >
              <small>{String(index + 1).padStart(2, "0")}</small>
              <span>{service.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function SiteNavClient({
  t,
  tattooServices,
  piercingServices,
}: {
  t: Dictionary["nav"];
  tattooServices: readonly NavService[];
  piercingServices: readonly NavService[];
}) {
  const lang = useLang();
  const pathname = usePathname();
  const { path } = splitLocale(pathname);
  const isHome = path === "/";
  const href = (target: string) => localePath(lang, target);
  const anchor = (id: string) => (isHome ? `#${id}` : href(`/#${id}`));

  const [navOpen, setNavOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState<ServiceCategory | null>(null);
  const [mobileCategory, setMobileCategory] = useState<ServiceCategory | null>(null);

  const navLinksRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<ServiceCategory, HTMLButtonElement | null>>({
    tattoo: null,
    piercing: null,
  });
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baseId = useId();

  const isCategoryCurrent = (categoryPath: string, items: readonly NavService[]) =>
    path === categoryPath || items.some((service) => path === serviceHref(service.slug));

  const categories = [
    {
      key: "tattoo" as const,
      number: "01",
      title: t.tattoos,
      path: "/services/tattoos",
      toggleLabel: t.toggleTattoos,
      countLabel: t.tattooCount,
      items: tattooServices,
      current: isCategoryCurrent("/services/tattoos", tattooServices),
    },
    {
      key: "piercing" as const,
      number: "02",
      title: t.piercings,
      path: "/services/piercings",
      toggleLabel: t.togglePiercings,
      countLabel: t.piercingCount,
      items: piercingServices,
      current: isCategoryCurrent("/services/piercings", piercingServices),
    },
  ];

  useEffect(() => {
    if (!navOpen) return;
    const previousOverflow = document.body.style.overflow;
    const mobile = window.matchMedia("(max-width: 980px)");
    const closeOnDesktop = () => { if (!mobile.matches) setNavOpen(false); };
    document.body.style.overflow = "hidden";
    mobile.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      mobile.removeEventListener("change", closeOnDesktop);
    };
  }, [navOpen]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (navOpen) mobileTriggerRef.current?.focus();
      if (openCategory) triggerRefs.current[openCategory]?.focus();
      setNavOpen(false);
      setMobileCategory(null);
      setOpenCategory(null);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [navOpen, openCategory]);

  useEffect(() => {
    if (!openCategory) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!navLinksRef.current?.contains(event.target as Node)) setOpenCategory(null);
    };

    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [openCategory]);

  useEffect(() => () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  }, []);

  const scheduleHover = (next: ServiceCategory | null, event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setOpenCategory(next);
    }, next ? HOVER_OPEN_DELAY : HOVER_CLOSE_DELAY);
  };

  const closeAll = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setOpenCategory(null);
    setMobileCategory(null);
    setNavOpen(false);
  };

  return (
    <header className={`landing-nav${navOpen ? " is-open" : ""}`}>
      <Link className="landing-nav-brand" href={isHome ? "#top" : href("/")} aria-label={t.homeLabel}>
        <span className="landing-nav-logo" aria-hidden="true">
          <Image src="/media/nav-kali.webp" alt="" width={66} height={66} loading="eager" unoptimized />
        </span>
        <span className="landing-nav-wordmark">
          <strong>Spiritual</strong>
          <small>{t.brandSub}</small>
        </span>
      </Link>

      <span className="landing-nav-edition" aria-hidden="true">
        {t.edition[0]}<br />{t.edition[1]}
      </span>

      <nav ref={navLinksRef} className="landing-nav-links" aria-label={t.primaryLabel}>
        {categories.map((category) => {
          const isOpen = openCategory === category.key;
          const panelId = `${baseId}-${category.key}-panel`;

          return (
            <div
              key={category.key}
              className={`site-nav-services${isOpen ? " is-open" : ""}`}
              onPointerEnter={(event) => scheduleHover(category.key, event)}
              onPointerLeave={(event) => scheduleHover(null, event)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setOpenCategory((current) => (current === category.key ? null : current));
                }
              }}
            >
              <div className="site-nav-services-control" data-current={category.current || undefined}>
                <Link className="site-nav-services-link" href={href(category.path)} onClick={closeAll}>
                  <small>{category.number}</small>
                  <span>{category.title}</span>
                </Link>
                <button
                  ref={(node) => { triggerRefs.current[category.key] = node; }}
                  type="button"
                  className="site-nav-services-trigger"
                  aria-label={category.toggleLabel}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenCategory((current) => (current === category.key ? null : category.key))}
                >
                  <i aria-hidden="true" />
                </button>
              </div>

              <div id={panelId} className="site-nav-panel" inert={!isOpen}>
                <div className="site-nav-panel-group">
                  <div className="site-nav-panel-heading">
                    <span>{category.title}</span>
                    <small>{format(category.countLabel, { n: category.items.length })}</small>
                  </div>
                  <ServiceLinks items={category.items} pathname={pathname} onNavigate={closeAll} />
                </div>

                <div className="site-nav-panel-aside">
                  <p>{t.asideTitle}</p>
                  <span>{t.asideText}</span>
                  <Link href={href("/services")} onClick={closeAll} prefetch={false}>
                    <span>{t.viewAllServices}</span><i aria-hidden="true">↗</i>
                  </Link>
                  <Link href={href("/contact")} onClick={closeAll} prefetch={false}>
                    <span>{t.freeConsultation}</span><i aria-hidden="true">↗</i>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}

        <Link href={href("/about-us")} aria-current={path === "/about-us" ? "page" : undefined} onClick={closeAll}>
          <small>03</small><span>{t.aboutUs}</span>
        </Link>
        <Link href={anchor("stories")} onClick={closeAll}>
          <small>04</small><span>{t.stories}</span>
        </Link>
        <Link href={href("/tattoo-shop-near")} aria-current={path.startsWith("/tattoo-shop-near") ? "page" : undefined} onClick={closeAll}>
          <small>05</small><span>{lang === "fr" ? "Quartiers" : "Areas we serve"}</span>
        </Link>
        <Link href={href("/contact")} aria-current={path === "/contact" ? "page" : undefined} onClick={closeAll}>
          <small>06</small><span>{t.contact}</span>
        </Link>
      </nav>

      <LanguageSwitch label={t.language} />

      <Link className="landing-nav-cta" href={href("/studio")} prefetch={false}>
        <span>{t.enterStudio}</span><i aria-hidden="true">↗</i>
      </Link>

      <button
        ref={mobileTriggerRef}
        className="landing-nav-toggle"
        type="button"
        aria-expanded={navOpen}
        aria-controls="landing-mobile-nav"
        onClick={() => navOpen ? closeAll() : setNavOpen(true)}
      >
        <span>{navOpen ? t.close : t.menu}</span>
        <i aria-hidden="true"><b /><b /></i>
      </button>

      <div
        id="landing-mobile-nav"
        className="landing-mobile-nav"
        aria-hidden={!navOpen}
        inert={!navOpen}
      >
        <nav aria-label={t.mobileLabel}>
          {categories.map((category) => {
            const isOpen = mobileCategory === category.key;
            const mobilePanelId = `${baseId}-mobile-${category.key}`;

            return (
              <div key={category.key}>
                <div className={`site-mobile-services-control${isOpen ? " is-open" : ""}`}>
                  <Link className="site-mobile-services-link" href={href(category.path)} onClick={closeAll}>
                    <small>{category.number} /</small><span>{category.title}</span>
                  </Link>
                  <button
                    type="button"
                    className="site-mobile-services-toggle"
                    aria-label={category.toggleLabel}
                    aria-expanded={isOpen}
                    aria-controls={mobilePanelId}
                    onClick={() => setMobileCategory((current) => (current === category.key ? null : category.key))}
                  >
                    <i aria-hidden="true">+</i>
                  </button>
                </div>
                <div
                  id={mobilePanelId}
                  className={`site-mobile-services${isOpen ? " is-open" : ""}`}
                  inert={!isOpen}
                >
                  <div>
                    <ServiceLinks items={category.items} pathname={pathname} onNavigate={closeAll} />
                  </div>
                </div>
              </div>
            );
          })}
          <Link href={href("/about-us")} aria-current={path === "/about-us" ? "page" : undefined} onClick={closeAll}>
            <small>03 /</small><span>{t.aboutUs}</span><i aria-hidden="true">↗</i>
          </Link>
          <Link href={anchor("stories")} onClick={closeAll}>
            <small>04 /</small><span>{t.stories}</span><i aria-hidden="true">↘</i>
          </Link>
          <Link href={href("/tattoo-shop-near")} onClick={closeAll}>
            <small>05 /</small><span>{lang === "fr" ? "Quartiers" : "Areas we serve"}</span><i aria-hidden="true">↘</i>
          </Link>
          <Link href={href("/studio")} prefetch={false} onClick={closeAll}>
            <small>06 /</small><span>{t.enterStudio}</span><i aria-hidden="true">↗</i>
          </Link>
          <Link href={href("/contact")} onClick={closeAll}>
            <small>07 /</small><span>{t.contactUs}</span><i aria-hidden="true">↗</i>
          </Link>
        </nav>
        <p>{t.mobileFoot}</p>
      </div>
    </header>
  );
}
