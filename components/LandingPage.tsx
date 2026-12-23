"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  NotebooksShelfIllustration,
  PdfBackupIllustration,
  StylusGesturesIllustration,
  WritingCanvasIllustration,
} from "@/components/FeatureIllustrations";
import NulisLogoAnimation from "@/components/NulisLogoAnimation";
import { CONTENT, type Locale } from "@/lib/content";
import { SITE_CONFIG } from "@/lib/site";

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[18px] w-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 3.25v9.5" />
      <path d="M6.25 9.5 10 13.25l3.75-3.75" />
      <path d="M4 15.75h12" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[17px] w-[17px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M11 4.25h4.75V9" />
      <path d="M8.75 11.25 15.75 4.25" />
      <path d="M14.75 11.75v3a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5v-8a1.5 1.5 0 0 1 1.5-1.5h3" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="7.25" y="7.25" width="9" height="9" rx="1.5" />
      <path d="M12.75 7.25v-2a1.5 1.5 0 0 0-1.5-1.5h-6a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m4.5 10.5 3.5 3.5 7.5-8" />
    </svg>
  );
}

function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      node.dataset.visible = "true";
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          node.dataset.visible = "true";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} data-visible="false" className={`reveal-block ${className}`}>
      {children}
    </div>
  );
}

const FOCUS_OUTLINE =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const FEATURE_ILLUSTRATIONS = [
  WritingCanvasIllustration,
  NotebooksShelfIllustration,
  StylusGesturesIllustration,
  PdfBackupIllustration,
] as const;

const SECTION_IDS = ["hero", "features", "privacy", "install"] as const;
type SectionId = (typeof SECTION_IDS)[number];

export default function LandingPage() {
  const [locale, setLocale] = useState<Locale>("id");
  const [activeSection, setActiveSection] = useState<SectionId>("hero");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (elements.length === 0) return;

    const updateActiveSection = () => {
      const activationLine = window.innerHeight * 0.4;
      let current = elements[0];

      for (const element of elements) {
        if (element.getBoundingClientRect().top <= activationLine) {
          current = element;
        } else {
          break;
        }
      }

      setActiveSection(current.id as SectionId);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  const t = CONTENT[locale];

  const sectionRail = [
    { id: "hero" as const, label: t.nav.home },
    { id: "features" as const, label: t.nav.features },
    { id: "privacy" as const, label: t.nav.privacy },
    { id: "install" as const, label: t.nav.install },
  ];

  const handleCopySha256 = async () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);

    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(SITE_CONFIG.apkSha256);
      if (!mountedRef.current) return;
      setCopyState("copied");
    } catch {
      if (!mountedRef.current) return;
      setCopyState("error");
    }

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setCopyState("idle");
    }, 2000);
  };

  const copyLabel =
    copyState === "copied"
      ? t.privacy.sha256.copiedLabel
      : copyState === "error"
        ? t.privacy.sha256.manualFallback
        : t.privacy.sha256.copyLabel;

  return (
    <div id="top" className="paper-sheet min-h-screen text-ink">
      {/* Unobtrusive floating language switcher — no navbar */}
      <div
        role="group"
        aria-label={t.nav.langToggleAria}
        className="fixed top-5 right-5 z-30 inline-flex items-center rounded-full border border-rule/90 bg-paper/85 p-1 shadow-[0_2px_10px_rgba(20,20,19,0.05)] backdrop-blur-md sm:top-6 sm:right-8"
      >
        {(["id", "en"] as const).map((code) => {
          const active = locale === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code)}
              aria-pressed={active}
              className={`min-h-[34px] min-w-[40px] cursor-pointer rounded-full px-3 text-[12px] font-medium uppercase tracking-[0.06em] transition-colors ${FOCUS_OUTLINE} ${
                active
                  ? "bg-ink text-paper"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {code.toUpperCase()}
            </button>
          );
        })}
      </div>

      {/* Quiet right-margin notebook index rail on wide desktop */}
      <nav
        aria-label={t.nav.mainNavAria}
        className="fixed right-7 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3.5 xl:flex"
      >
        {sectionRail.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.id === "hero" ? "#top" : `#${item.id}`}
              aria-current={isActive ? "location" : undefined}
              className={`group inline-flex items-center gap-2.5 rounded-full py-1 pl-2 pr-0.5 transition-colors ${FOCUS_OUTLINE}`}
            >
              <span
                className={`font-mono text-[11px] tracking-[0.04em] transition-all duration-200 ${
                  isActive
                    ? "translate-x-0 text-ink opacity-100"
                    : "translate-x-1 text-ink-muted opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                }`}
              >
                {item.label}
              </span>
              <span
                aria-hidden="true"
                className={`block h-[1.5px] rounded-full transition-all duration-300 ${
                  isActive
                    ? "w-6 bg-ink"
                    : "w-3 bg-rule-strong group-hover:w-5 group-hover:bg-ink-muted"
                }`}
              />
            </a>
          );
        })}
      </nav>

      <main className="mx-auto w-full max-w-[1080px] px-6 sm:px-10 lg:px-12">
        <section
          id="hero"
          className="flex min-h-[min(100svh,820px)] flex-col items-center justify-center py-16 text-center md:py-20"
        >
          <NulisLogoAnimation />

          <h1 className="mt-4 font-serif text-[2.5rem] font-normal leading-[1.08] tracking-[-0.02em] text-ink sm:text-[3.25rem] lg:text-[3.75rem]">
            {SITE_CONFIG.slogan}
          </h1>

          <p className="mt-4 max-w-[540px] text-[1.0625rem] leading-[1.6] text-ink-secondary lg:text-[1.1875rem]">
            {t.hero.subtitle}
          </p>

          <p className="mt-6 font-mono text-[13px] text-ink-graphite tabular-nums">
            {`v${SITE_CONFIG.version} · ${SITE_CONFIG.minAndroid} · ${t.hero.metaOffline}`}
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <a
              href="#install"
              className={`inline-flex min-h-[48px] items-center justify-center rounded-[6px] bg-ink px-6 text-[15px] font-medium text-paper transition-colors hover:bg-ink-hover ${FOCUS_OUTLINE}`}
            >
              {t.hero.ctaPrimary}
            </a>
            <a
              href="#features"
              className={`inline-flex min-h-[48px] items-center justify-center rounded-[6px] px-4 text-[15px] font-medium text-ink underline decoration-rule-strong underline-offset-4 transition-colors hover:decoration-ink ${FOCUS_OUTLINE}`}
            >
              {t.hero.ctaSecondary}
            </a>
          </div>
        </section>

        <section
          id="features"
          className="scroll-mt-8 border-t border-rule/80 py-16 md:py-24"
        >
          <Reveal>
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-graphite tabular-nums">
              {`${t.features.sectionNumber} · ${t.nav.features}`}
            </p>
            <h2 className="mt-2.5 font-serif text-[2rem] font-normal leading-[1.15] tracking-[-0.015em] text-ink sm:text-[2.375rem]">
              {t.features.heading}
            </h2>
            <p className="mt-3 max-w-[600px] text-[1.0625rem] leading-[1.65] text-ink-secondary">
              {t.features.intro}
            </p>
          </Reveal>

          <div className="mt-12 divide-y divide-rule/70">
            {t.features.groups.map((group, index) => {
              const Illustration = FEATURE_ILLUSTRATIONS[index];
              const illustrationFirst = index % 2 === 1;

              return (
                <Reveal
                  key={group.code}
                  className="grid grid-cols-1 gap-8 py-10 first:pt-0 md:py-14 lg:grid-cols-12 lg:items-center lg:gap-12"
                >
                  <div
                    className={`lg:col-span-6 ${
                      illustrationFirst ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[12px] tracking-[0.06em] text-ink-graphite tabular-nums">
                        {group.code}
                      </span>
                      <h3 className="font-serif text-[1.5rem] font-normal leading-[1.2] tracking-[-0.01em] text-ink sm:text-[1.75rem]">
                        {group.title}
                      </h3>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-[15px] leading-[1.65] text-ink-secondary">
                      {group.items.map((item) => (
                        <li key={item} className="flex gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-[0.65em] h-1 w-1 shrink-0 rounded-full bg-ink-graphite"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className={`lg:col-span-6 ${
                      illustrationFirst ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <Illustration locale={locale} />
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal className="mt-4 rounded-r-[10px] border-l-2 border-ink-muted bg-paper-subtle/90 px-6 py-6 md:px-8 md:py-7">
            <h3 className="font-serif text-[1.375rem] font-normal leading-[1.25] text-ink">
              {t.features.limitations.heading}
            </h3>
            <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2.5 text-[14px] leading-[1.6] text-ink-secondary lg:grid-cols-2">
              {t.features.limitations.items.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="font-mono text-ink-graphite"
                  >
                    —
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section
          id="privacy"
          className="scroll-mt-8 border-t border-rule/80 py-16 md:py-24"
        >
          <Reveal>
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-graphite tabular-nums">
              {`${t.privacy.sectionNumber} · ${t.nav.privacy}`}
            </p>
            <h2 className="mt-2.5 font-serif text-[2rem] font-normal leading-[1.15] tracking-[-0.015em] text-ink sm:text-[2.375rem]">
              {t.privacy.heading}
            </h2>
            <p className="mt-3 max-w-[600px] text-[1.0625rem] leading-[1.65] text-ink-secondary">
              {t.privacy.intro}
            </p>
          </Reveal>

          <Reveal className="mt-10 grid grid-cols-1 divide-y divide-rule overflow-hidden rounded-[12px] border border-rule bg-paper lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div>
              <div className="flex items-center justify-between border-b-2 border-ink bg-paper-subtle px-6 py-4">
                <h3 className="font-serif text-[1.25rem] font-normal text-ink">
                  {t.privacy.neverUsed.title}
                </h3>
                <span className="font-mono text-[15px] font-medium text-ink tabular-nums">
                  {t.privacy.neverUsed.zeroBadge}
                </span>
              </div>
              <dl className="divide-y divide-rule px-6">
                {t.privacy.neverUsed.items.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-4 py-4"
                  >
                    <div>
                      <dt className="text-[15px] font-medium text-ink">
                        {row.label}
                      </dt>
                      <dd className="mt-1 text-[14px] leading-[1.55] text-ink-secondary">
                        {row.detail}
                      </dd>
                    </div>
                    <span className="shrink-0 font-mono text-[15px] font-medium text-ink tabular-nums">
                      {t.privacy.neverUsed.zeroBadge}
                    </span>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex flex-col">
              <div className="border-b-2 border-ink-muted bg-paper-subtle px-6 py-4">
                <h3 className="font-serif text-[1.25rem] font-normal text-ink">
                  {t.privacy.limitedAccess.title}
                </h3>
              </div>
              <dl className="divide-y divide-rule px-6">
                {t.privacy.limitedAccess.items.map((row) => (
                  <div key={row.label} className="py-4">
                    <dt className="text-[15px] font-medium text-ink">
                      {row.label}
                    </dt>
                    <dd className="mt-1 text-[14px] leading-[1.55] text-ink-secondary">
                      {row.detail}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-auto border-t border-rule bg-paper-subtle/60 px-6 py-4 text-[13px] leading-[1.55] text-ink-muted">
                {t.privacy.limitedAccess.androidxNote}
              </p>
            </div>
          </Reveal>

          <Reveal className="mt-6 rounded-[12px] border border-rule bg-paper-subtle px-6 py-5">
            <h3 className="text-[15px] font-medium text-ink">
              {t.privacy.transparentNotes.title}
            </h3>
            <ul className="mt-3 space-y-2 text-[14px] leading-[1.6] text-ink-secondary">
              {t.privacy.transparentNotes.items.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span
                    aria-hidden="true"
                    className="font-mono text-ink-graphite"
                  >
                    —
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal className="mt-6 rounded-[12px] border border-ink/25 bg-paper px-5 py-5 md:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-[15px] font-medium text-ink">
                  {t.privacy.sha256.title}
                </h3>
                <p className="mt-0.5 font-mono text-[13px] text-ink-muted">
                  {SITE_CONFIG.apkFileName}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopySha256}
                className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 self-start rounded-[6px] border border-ink/25 bg-paper-subtle px-4 text-[13px] font-medium text-ink transition-colors hover:border-ink hover:bg-paper-inset sm:self-auto ${FOCUS_OUTLINE}`}
              >
                {copyState === "copied" ? <CheckIcon /> : <CopyIcon />}
                <span>{copyLabel}</span>
              </button>
            </div>

            <span className="sr-only" aria-live="polite">
              {copyState === "copied"
                ? t.privacy.sha256.copiedLabel
                : copyState === "error"
                  ? t.privacy.sha256.manualFallback
                  : ""}
            </span>

            <code className="mt-3 block select-all break-all rounded-[6px] border border-rule bg-paper-subtle px-3.5 py-2.5 font-mono text-[13px] leading-[1.5] text-ink">
              {SITE_CONFIG.apkSha256}
            </code>

            <div className="mt-3 grid grid-cols-1 gap-2.5 font-mono text-[12px] text-ink-muted sm:grid-cols-2">
              <code className="break-all rounded-[6px] bg-paper-subtle px-3 py-2">
                {`sha256sum ${SITE_CONFIG.apkFileName}`}
              </code>
              <code className="break-all rounded-[6px] bg-paper-subtle px-3 py-2">
                {`Get-FileHash ${SITE_CONFIG.apkFileName} -Algorithm SHA256`}
              </code>
            </div>
          </Reveal>
        </section>

        <section
          id="install"
          className="scroll-mt-8 border-t border-rule/80 py-16 md:py-24"
        >
          <Reveal className="rounded-[12px] border border-ink/20 bg-paper-subtle/90 px-6 py-10 text-center md:px-12 md:py-14">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-ink-graphite tabular-nums">
              {`${t.install.sectionNumber} · ${t.nav.install}`}
            </p>
            <h2 className="mt-2.5 font-serif text-[2rem] font-normal leading-[1.15] tracking-[-0.015em] text-ink sm:text-[2.375rem]">
              {t.install.heading}
            </h2>
            <p className="mx-auto mt-3 max-w-[540px] text-[1.0625rem] leading-[1.6] text-ink-secondary">
              {t.install.description}
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href={SITE_CONFIG.apkDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[6px] bg-ink px-6 text-[15px] font-medium text-paper transition-colors hover:bg-ink-hover sm:w-auto ${FOCUS_OUTLINE}`}
              >
                <DownloadIcon />
                <span>{`${t.install.downloadCta} (v${SITE_CONFIG.version})`}</span>
              </a>

              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[6px] border border-ink/35 bg-paper px-6 text-[15px] font-medium text-ink transition-colors hover:border-ink hover:bg-paper-pure sm:w-auto ${FOCUS_OUTLINE}`}
              >
                <span>{t.install.sourceCta}</span>
                <ExternalLinkIcon />
              </a>
            </div>

            <p className="mt-6 font-mono text-[13px] text-ink-graphite tabular-nums">
              {`v${SITE_CONFIG.version} · ${SITE_CONFIG.minAndroid} · ${SITE_CONFIG.apkSizeLabel} · ${t.footer.licenseLabel}`}
            </p>

            <div className="mx-auto mt-8 max-w-[600px] border-t border-rule/80 pt-6 text-left">
              <h3 className="text-[14px] font-medium text-ink">
                {t.install.upgradeNote.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-[1.6] text-ink-secondary">
                {t.install.upgradeNote.body}
              </p>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-rule/80 py-8">
        <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-3 px-6 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-12">
          <p className="text-[14px] text-ink-muted">
            {`${SITE_CONFIG.appName} · © 2026 ${SITE_CONFIG.creator} · ${t.footer.licenseLabel}`}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[44px] items-center rounded-[6px] px-1 text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
            >
              {t.footer.githubLabel}
            </a>
            <a
              href={SITE_CONFIG.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[44px] items-center rounded-[6px] px-1 text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
            >
              {t.footer.licenseLabel}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
