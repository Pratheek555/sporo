"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, splitLocale } from "../lib/i18n/config";
import type { Dictionary } from "../lib/i18n/dictionaries/en";
import { useLang } from "../lib/i18n/locale-context";
import LanguageSwitch from "./language-switch";

export default function SiteNavClient({ t }: { t: Dictionary["nav"] }) {
  const lang = useLang();
  const pathname = usePathname();
  const { path } = splitLocale(pathname);
  const isHome = path === "/";
  const href = (target: string) => localePath(lang, target);
  const anchor = (id: string) => (isHome ? `#${id}` : href(`/#${id}`));

  const [navOpen, setNavOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);

  const servicesRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const mobileServicesId = useId();
  const onServicesPage = path.startsWith("/services");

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
      if (servicesOpen) triggerRef.current?.focus();
      setNavOpen(false);
      setMobileServicesOpen(false);
      setServicesOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [navOpen, servicesOpen]);

  useEffect(() => {
    if (!servicesOpen) return;

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!servicesRef.current?.contains(event.target as Node)) setServicesOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [servicesOpen]);

  const closeAll = () => {
    setServicesOpen(false);
    setMobileServicesOpen(false);
    setNavOpen(false);
  };

  const directoryLinks = [
    { path: "/services/tattoos", label: t.tattoos },
    { path: "/services/piercings", label: t.piercings },
    { path: "/services#service-directory", label: t.allServices },
  ].map(({ path, label }) => (
    <Link key={path} href={href(path)} onClick={closeAll} prefetch={false}>
      <span>{label}</span><i aria-hidden="true">↗</i>
    </Link>
  ));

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

      <nav className="landing-nav-links" aria-label={t.primaryLabel}>
        <div
          ref={servicesRef}
          className={`site-nav-services${servicesOpen ? " is-open" : ""}`}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setServicesOpen(false);
            }
          }}
        >
          <div className="site-nav-services-control" data-current={onServicesPage || undefined}>
            <Link className="site-nav-services-link" href={href("/services")} onClick={closeAll}>
              <small>01</small>
              <span>{t.services}</span>
            </Link>
            <button
              ref={triggerRef}
              type="button"
              className="site-nav-services-trigger"
              aria-label={t.toggleServices}
              aria-expanded={servicesOpen}
              aria-controls={panelId}
              onClick={() => setServicesOpen((open) => !open)}
            >
              <i aria-hidden="true" />
            </button>
          </div>

          <div id={panelId} className="site-nav-panel" inert={!servicesOpen}>
            {directoryLinks}
          </div>
        </div>

        <Link href={href("/about-us")} aria-current={path === "/about-us" ? "page" : undefined} onClick={closeAll}>
          <small>02</small><span>{t.aboutUs}</span>
        </Link>
        <Link href={anchor("stories")} onClick={closeAll}>
          <small>03</small><span>{t.stories}</span>
        </Link>
        <Link href={href("/tattoo-shop-near")} aria-current={path.startsWith("/tattoo-shop-near") ? "page" : undefined} onClick={closeAll}>
          <small>04</small><span>{lang === "fr" ? "Quartiers" : "Areas we serve"}</span>
        </Link>
        <Link href={href("/contact")} aria-current={path === "/contact" ? "page" : undefined} onClick={closeAll}>
          <small>05</small><span>{t.contact}</span>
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
          <div className={`site-mobile-services-control${mobileServicesOpen ? " is-open" : ""}`}>
            <Link className="site-mobile-services-link" href={href("/services")} onClick={closeAll}>
              <small>01 /</small><span>{t.services}</span>
            </Link>
            <button
              type="button"
              className="site-mobile-services-toggle"
              aria-label={t.toggleCategories}
              aria-expanded={mobileServicesOpen}
              aria-controls={mobileServicesId}
              onClick={() => setMobileServicesOpen((open) => !open)}
            >
              <i aria-hidden="true">+</i>
            </button>
          </div>
          <div
            id={mobileServicesId}
            className={`site-mobile-services${mobileServicesOpen ? " is-open" : ""}`}
            inert={!mobileServicesOpen}
          >
            <div>{directoryLinks}</div>
          </div>
          <Link href={href("/about-us")} aria-current={path === "/about-us" ? "page" : undefined} onClick={closeAll}>
            <small>02 /</small><span>{t.aboutUs}</span><i aria-hidden="true">↗</i>
          </Link>
          <Link href={anchor("stories")} onClick={closeAll}>
            <small>03 /</small><span>{t.stories}</span><i aria-hidden="true">↘</i>
          </Link>
          <Link href={href("/tattoo-shop-near")} onClick={closeAll}>
            <small>04 /</small><span>{lang === "fr" ? "Quartiers" : "Areas we serve"}</span><i aria-hidden="true">↘</i>
          </Link>
          <Link href={href("/studio")} prefetch={false} onClick={closeAll}>
            <small>05 /</small><span>{t.enterStudio}</span><i aria-hidden="true">↗</i>
          </Link>
          <Link href={href("/contact")} onClick={closeAll}>
            <small>06 /</small><span>{t.contactUs}</span><i aria-hidden="true">↗</i>
          </Link>
        </nav>
        <p>{t.mobileFoot}</p>
      </div>
    </header>
  );
}
