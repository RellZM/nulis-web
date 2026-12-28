"use client";

import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";
import BookStage from "@/components/BookStage";
import NulisLogoAnimation from "@/components/NulisLogoAnimation";
import { CONTENT, type Locale } from "@/lib/content";
import { scrollToTarget, startScroll, watchReveals } from "@/lib/scroll-engine";
import { SITE_CONFIG } from "@/lib/site";

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[18px] w-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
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
      className="h-[16px] w-[16px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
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

const FOCUS_OUTLINE =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export default function LandingPage() {
  const [locale, setLocale] = useState<Locale>("id");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    mountedRef.current = true;
    const stopScroll = startScroll();
    const stopReveals = rootRef.current
      ? watchReveals(rootRef.current)
      : () => {};

    return () => {
      mountedRef.current = false;
      stopReveals();
      stopScroll();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const t = CONTENT[locale];

  const handleAnchorClick = (hash: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    scrollToTarget(hash);
  };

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

  const navLinks = [
    { href: "#features", label: t.nav.features },
    { href: "#privacy", label: t.nav.privacy },
    { href: "#install", label: t.nav.install },
  ];

  return (
    <div id="top" ref={rootRef} className="paper-sheet min-h-screen text-ink">
      {/* Lightweight borderless sticky header */}
      <header className="sticky top-0 z-40 h-14 bg-paper/85 backdrop-blur-sm md:h-16">
        <div className="mx-auto flex h-full w-full max-w-[1280px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
          <a
            href="#hero"
            onClick={handleAnchorClick("#hero")}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 px-0.5 ${FOCUS_OUTLINE}`}
          >
            <span
              aria-hidden="true"
              className="block h-[6px] w-[6px] shrink-0 bg-ink"
            />
            <span className="font-display text-[13px] font-bold tracking-[0.04em] text-ink sm:text-[15px]">
              NULIS
            </span>
          </a>

          <nav
            aria-label={t.nav.mainNavAria}
            className="flex items-center gap-3 sm:gap-7"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleAnchorClick(item.href)}
                className={`inline-flex min-h-[40px] items-center px-0.5 font-mono text-[12px] font-medium text-ink-secondary transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div
            role="group"
            aria-label={t.nav.langToggleAria}
            className="inline-flex shrink-0 items-center gap-0.5 bg-paper-subtle/90 p-0.5"
          >
            {(["id", "en"] as const).map((code) => {
              const active = locale === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  aria-pressed={active}
                  className={`min-h-[32px] min-w-[34px] cursor-pointer px-2 font-mono text-[11px] font-medium transition-colors sm:min-w-[38px] ${FOCUS_OUTLINE} ${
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
        </div>
      </header>

      <main>
        {/* Hero */}
        <section
          id="hero"
          className="mx-auto flex min-h-[calc(100svh-3.5rem)] w-full max-w-[1080px] flex-col items-center justify-center px-5 py-12 text-center md:min-h-[calc(100svh-4rem)] md:px-10 md:py-16"
        >
          <NulisLogoAnimation />

          <h1 className="mt-4 font-display text-[1.875rem] font-normal leading-[1.15] tracking-[-0.02em] text-ink sm:text-[2.625rem] lg:text-[3.25rem]">
            {SITE_CONFIG.slogan}
          </h1>

          <p className="mt-4 max-w-[540px] text-[1rem] leading-[1.6] text-ink-secondary sm:text-[1.0625rem] lg:text-[1.1875rem]">
            {t.hero.subtitle}
          </p>

          <p className="mt-5 font-mono text-[12px] text-ink-graphite tabular-nums sm:text-[13px]">
            {`v${SITE_CONFIG.version} · ${SITE_CONFIG.minAndroid} · ${t.hero.metaOffline}`}
          </p>

          <div className="mt-8 flex w-full max-w-[440px] flex-col items-stretch justify-center gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
            <a
              href="#install"
              onClick={handleAnchorClick("#install")}
              className={`inline-flex min-h-[48px] items-center justify-center bg-ink px-7 font-mono text-[13px] font-medium text-paper transition-colors hover:bg-ink-hover ${FOCUS_OUTLINE}`}
            >
              {t.hero.ctaPrimary}
            </a>
            <a
              href="#features"
              onClick={handleAnchorClick("#features")}
              className={`inline-flex min-h-[48px] items-center justify-center bg-paper-subtle px-7 font-mono text-[13px] font-medium text-ink transition-colors hover:bg-paper-inset ${FOCUS_OUTLINE}`}
            >
              {t.hero.ctaSecondary}
            </a>
          </div>
        </section>

        {/* Pinned seamless 3D pixel book stage */}
        <BookStage
          features={t.features}
          locale={locale}
        />

        {/* Continuous borderless paper flow after the pinned stage */}
        <div className="paper-sheet relative z-10">
          <div className="mx-auto w-full max-w-[1080px] px-5 sm:px-8 lg:px-12">
            {/* Honest Limitations */}
            <section className="py-20 md:py-28">
              <div
                data-reveal
                className="bg-paper-subtle/60 px-6 py-8 md:px-10 md:py-10"
              >
                <h3 className="font-display text-[1.125rem] font-normal leading-[1.25] text-ink sm:text-[1.35rem]">
                  {t.features.limitations.heading}
                </h3>
                <ul className="mt-6 grid grid-cols-1 gap-x-10 gap-y-3 text-[14px] leading-[1.65] text-ink-secondary lg:grid-cols-2">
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
              </div>
            </section>

            {/* 02 · Privacy */}
            <section
              id="privacy"
              className="scroll-mt-16 py-20 md:py-28"
            >
              <div data-reveal>
                <h2 className="font-display text-[1.5rem] font-normal leading-[1.2] tracking-[-0.015em] text-ink sm:text-[2rem]">
                  {t.privacy.heading}
                </h2>
                <p className="mt-3 max-w-[600px] text-[1rem] leading-[1.65] text-ink-secondary sm:text-[1.0625rem]">
                  {t.privacy.intro}
                </p>
              </div>

              <div
                data-reveal
                style={{ "--i": 1 } as CSSProperties}
                className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 border-b border-rule pb-3">
                    <h3 className="font-display text-[1rem] font-normal text-ink sm:text-[1.125rem]">
                      {t.privacy.neverUsed.title}
                    </h3>
                    <span className="bg-ink px-2 py-0.5 font-mono text-[12px] text-paper tabular-nums">
                      {t.privacy.neverUsed.zeroBadge}
                    </span>
                  </div>
                  <dl className="divide-y divide-rule">
                    {t.privacy.neverUsed.items.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-start justify-between gap-4 py-4"
                      >
                        <div>
                          <dt className="text-[15px] font-medium text-ink">
                            {row.label}
                          </dt>
                          <dd className="mt-1 text-[14px] leading-[1.6] text-ink-secondary">
                            {row.detail}
                          </dd>
                        </div>
                        <span className="shrink-0 bg-paper-inset px-2 py-0.5 font-mono text-[11px] text-ink tabular-nums">
                          {t.privacy.neverUsed.zeroBadge}
                        </span>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="flex flex-col">
                  <div className="border-b border-rule pb-3">
                    <h3 className="font-display text-[1rem] font-normal text-ink sm:text-[1.125rem]">
                      {t.privacy.limitedAccess.title}
                    </h3>
                  </div>
                  <dl className="divide-y divide-rule">
                    {t.privacy.limitedAccess.items.map((row) => (
                      <div key={row.label} className="py-4">
                        <dt className="text-[15px] font-medium text-ink">
                          {row.label}
                        </dt>
                        <dd className="mt-1 text-[14px] leading-[1.6] text-ink-secondary">
                          {row.detail}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-6 text-[13px] leading-[1.6] text-ink-muted">
                    {t.privacy.limitedAccess.androidxNote}
                  </p>
                </div>
              </div>

              <div
                data-reveal
                style={{ "--i": 2 } as CSSProperties}
                className="mt-12 bg-paper-subtle/60 px-6 py-7 md:px-8 md:py-8"
              >
                <h3 className="text-[15px] font-medium text-ink">
                  {t.privacy.transparentNotes.title}
                </h3>
                <ul className="mt-3 space-y-2.5 text-[14px] leading-[1.65] text-ink-secondary">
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
              </div>

              <div
                data-reveal
                style={{ "--i": 3 } as CSSProperties}
                className="mt-8 bg-paper-subtle/60 px-6 py-7 md:px-8 md:py-8"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-[15px] font-medium text-ink">
                      {t.privacy.sha256.title}
                    </h3>
                    <p className="mt-1 font-mono text-[13px] text-ink-muted">
                      {SITE_CONFIG.apkFileName}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopySha256}
                    className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 self-start bg-paper-inset px-5 font-mono text-[12px] font-medium text-ink transition-colors hover:bg-ink hover:text-paper sm:self-auto ${FOCUS_OUTLINE}`}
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

                <code className="mt-4 block select-all break-all bg-paper px-4 py-3 font-mono text-[13px] leading-[1.55] text-ink">
                  {SITE_CONFIG.apkSha256}
                </code>

                <div className="mt-3 grid grid-cols-1 gap-3 font-mono text-[12px] text-ink-muted sm:grid-cols-2">
                  <code className="break-all bg-paper px-3.5 py-2.5">
                    {`sha256sum ${SITE_CONFIG.apkFileName}`}
                  </code>
                  <code className="break-all bg-paper px-3.5 py-2.5">
                    {`Get-FileHash ${SITE_CONFIG.apkFileName} -Algorithm SHA256`}
                  </code>
                </div>
              </div>
            </section>

            {/* 03 · Install */}
            <section
              id="install"
              className="scroll-mt-16 py-20 md:py-28"
            >
              <div
                data-reveal
                className="bg-paper-subtle/60 px-6 py-14 text-center md:px-14 md:py-20"
              >
                <h2 className="font-display text-[1.5rem] font-normal leading-[1.2] tracking-[-0.015em] text-ink sm:text-[2rem]">
                  {t.install.heading}
                </h2>
                <p className="mx-auto mt-3 max-w-[540px] text-[1rem] leading-[1.65] text-ink-secondary sm:text-[1.0625rem]">
                  {t.install.description}
                </p>

                <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                  <a
                    href={SITE_CONFIG.apkDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[48px] items-center justify-center gap-2.5 bg-ink px-7 font-mono text-[13px] font-medium text-paper transition-colors hover:bg-ink-hover ${FOCUS_OUTLINE}`}
                  >
                    <DownloadIcon />
                    <span>{`${t.install.downloadCta} (v${SITE_CONFIG.version})`}</span>
                  </a>

                  <a
                    href={SITE_CONFIG.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[48px] items-center justify-center gap-2.5 bg-paper px-7 font-mono text-[13px] font-medium text-ink transition-colors hover:bg-paper-inset ${FOCUS_OUTLINE}`}
                  >
                    <span>{t.install.sourceCta}</span>
                    <ExternalLinkIcon />
                  </a>
                </div>

                <p className="mt-6 font-mono text-[12px] text-ink-muted tabular-nums sm:text-[13px]">
                  {`v${SITE_CONFIG.version} · ${SITE_CONFIG.minAndroid} · ${SITE_CONFIG.apkSizeLabel} · ${t.footer.licenseLabel}`}
                </p>

                <div className="mx-auto mt-10 max-w-[600px] text-left">
                  <h3 className="text-[14px] font-medium text-ink">
                    {t.install.upgradeNote.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-[1.65] text-ink-secondary">
                    {t.install.upgradeNote.body}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="paper-sheet relative z-10 py-12 md:py-16">
        <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <p className="text-[14px] text-ink-muted">
            {`${SITE_CONFIG.appName} · © 2026 ${SITE_CONFIG.creator} · ${t.footer.licenseLabel}`}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[44px] items-center px-1 text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
            >
              {t.footer.githubLabel}
            </a>
            <a
              href={SITE_CONFIG.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[44px] items-center px-1 text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
            >
              {t.footer.licenseLabel}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
