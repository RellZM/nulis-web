"use client";

import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import BookStage, { type BookStageHandle } from "@/components/BookStage";
import { CONTENT, type Locale } from "@/lib/content";
import {
  scrollToTarget,
  startScroll,
  watchReveals,
} from "@/lib/scroll-engine";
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
const FOCUS_OUTLINE_ON_INK =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

export default function LandingPage() {
  const [locale, setLocale] = useState<Locale>("id");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bookStageRef = useRef<BookStageHandle | null>(null);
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

  const handleAnchorClick =
    (hash: string) => (e: MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      scrollToTarget(hash);
    };

  const handleWordmarkClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    bookStageRef.current?.jumpToProgress(0);
  };

  const handleFeaturesClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    bookStageRef.current?.jumpToProgress(0.2);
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

  return (
    <div id="top" ref={rootRef} className="min-h-screen bg-paper text-ink">
      {/* Borderless sticky header */}
      <header className="sticky top-0 z-40 h-14 bg-paper/88 backdrop-blur-sm md:h-16">
        <div className="mx-auto flex h-full w-full max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <a
            href="#hero"
            onClick={handleWordmarkClick}
            className={`inline-flex min-h-[44px] shrink-0 items-center font-display text-[24px] leading-none text-ink md:text-[26px] ${FOCUS_OUTLINE}`}
          >
            {SITE_CONFIG.appName}
          </a>

          <div className="flex items-center gap-4 sm:gap-8">
            <nav
              aria-label={t.nav.mainNavAria}
              className="flex items-center gap-3 sm:gap-7"
            >
              <a
                href="#features"
                onClick={handleFeaturesClick}
                className={`inline-flex min-h-[44px] items-center px-1 font-sans text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
              >
                {t.nav.features}
              </a>
              <a
                href="#privacy"
                onClick={handleAnchorClick("#privacy")}
                className={`inline-flex min-h-[44px] items-center px-1 font-sans text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
              >
                {t.nav.privacy}
              </a>
              <a
                href="#install"
                onClick={handleAnchorClick("#install")}
                className={`inline-flex min-h-[44px] items-center px-1 font-sans text-[14px] text-ink-muted transition-colors hover:text-ink ${FOCUS_OUTLINE}`}
              >
                {t.nav.install}
              </a>
            </nav>

            <div
              role="group"
              aria-label={t.nav.langToggleAria}
              className="inline-flex shrink-0 items-center"
            >
              <button
                type="button"
                onClick={() => setLocale("id")}
                aria-pressed={locale === "id"}
                className={`inline-flex min-h-[44px] min-w-[34px] cursor-pointer items-center justify-center font-mono text-[12px] transition-colors ${FOCUS_OUTLINE} ${
                  locale === "id"
                    ? "text-ink underline decoration-1 underline-offset-4"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                ID
              </button>
              <span
                aria-hidden="true"
                className="select-none font-mono text-[12px] text-ink-subtle"
              >
                /
              </span>
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-pressed={locale === "en"}
                className={`inline-flex min-h-[44px] min-w-[34px] cursor-pointer items-center justify-center font-mono text-[12px] transition-colors ${FOCUS_OUTLINE} ${
                  locale === "en"
                    ? "text-ink underline decoration-1 underline-offset-4"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="-mt-14 md:-mt-16">
        {/* Unified Hero + Pinned 3D Book Monograph Stage */}
        <BookStage
          ref={bookStageRef}
          hero={t.hero}
          features={t.features}
          locale={locale}
          onInstallClick={handleAnchorClick("#install")}
        />

        {/* Architecture & Honest Limitations (40/60 editorial index) */}
        <section className="py-24 md:py-36">
          <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
              <div
                data-reveal
                className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start"
              >
                <h2 className="font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-normal leading-[1.04] tracking-[-0.02em] text-ink">
                  {t.features.heading}
                </h2>
                <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.68] text-ink-secondary sm:text-[16px]">
                  {t.features.intro}
                </p>
              </div>

              <div
                data-reveal
                style={{ "--i": 1 } as CSSProperties}
                className="lg:col-span-7"
              >
                <h3 className="font-sans text-[18px] font-medium leading-[1.35] text-ink">
                  {t.features.limitations.heading}
                </h3>
                <ul className="mt-6 space-y-4 text-[15px] leading-[1.68] text-ink-secondary">
                  {t.features.limitations.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="shrink-0 font-mono text-ink-muted"
                      >
                        -
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & SHA-256 Verification (40/60 editorial index) */}
        <section id="privacy" className="scroll-mt-16 py-24 md:py-36">
          <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
              <div
                data-reveal
                className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start"
              >
                <h2 className="font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-normal leading-[1.04] tracking-[-0.02em] text-ink">
                  {t.privacy.heading}
                </h2>
                <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.68] text-ink-secondary sm:text-[16px]">
                  {t.privacy.intro}
                </p>
              </div>

              <div className="space-y-16 lg:col-span-7">
                {/* Block A: Never Used with monumental zero */}
                <div
                  data-reveal
                  className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-10"
                >
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-display text-[clamp(4.5rem,8vw,7.5rem)] leading-[0.82] text-ink tabular-nums"
                  >
                    {t.privacy.neverUsed.zeroBadge}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-sans text-[18px] font-medium leading-[1.35] text-ink">
                      {t.privacy.neverUsed.title}
                    </h3>
                    <dl className="mt-5 space-y-5">
                      {t.privacy.neverUsed.items.map((row) => (
                        <div key={row.label}>
                          <dt className="text-[15px] font-medium text-ink">
                            {row.label}
                          </dt>
                          <dd className="mt-1 text-[14.5px] leading-[1.65] text-ink-secondary">
                            {row.detail}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {/* Block B: Limited User-Initiated Access */}
                <div data-reveal style={{ "--i": 1 } as CSSProperties}>
                  <h3 className="font-sans text-[18px] font-medium leading-[1.35] text-ink">
                    {t.privacy.limitedAccess.title}
                  </h3>
                  <dl className="mt-5 grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2">
                    {t.privacy.limitedAccess.items.map((row) => (
                      <div key={row.label}>
                        <dt className="text-[15px] font-medium text-ink">
                          {row.label}
                        </dt>
                        <dd className="mt-1 text-[14.5px] leading-[1.65] text-ink-secondary">
                          {row.detail}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-6 text-[13.5px] leading-[1.65] text-ink-muted">
                    {t.privacy.limitedAccess.androidxNote}
                  </p>
                </div>

                {/* Block C: Transparent Notes */}
                <div data-reveal style={{ "--i": 2 } as CSSProperties}>
                  <h3 className="font-sans text-[18px] font-medium leading-[1.35] text-ink">
                    {t.privacy.transparentNotes.title}
                  </h3>
                  <ul className="mt-5 space-y-3.5 text-[14.5px] leading-[1.65] text-ink-secondary">
                    {t.privacy.transparentNotes.items.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span
                          aria-hidden="true"
                          className="shrink-0 font-mono text-ink-muted"
                        >
                          -
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Block D: APK SHA-256 Verification */}
                <div data-reveal style={{ "--i": 3 } as CSSProperties}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-sans text-[18px] font-medium leading-[1.35] text-ink">
                        {t.privacy.sha256.title}
                      </h3>
                      <p className="mt-1 font-mono text-[13px] text-ink-muted">
                        {SITE_CONFIG.apkFileName}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopySha256}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 self-start rounded-[4px] border border-ink/20 px-4 font-mono text-[12px] font-medium text-ink transition-colors hover:bg-ink hover:text-paper sm:self-auto ${FOCUS_OUTLINE}`}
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

                  <code className="mt-4 block select-all break-all rounded-[4px] bg-paper-lift px-4 py-3.5 font-mono text-[13px] leading-[1.55] text-ink">
                    {SITE_CONFIG.apkSha256}
                  </code>

                  <div className="mt-3 space-y-1 font-mono text-[12px] leading-[1.6] text-ink-muted">
                    <p className="break-all">
                      <code>{`sha256sum ${SITE_CONFIG.apkFileName}`}</code>
                    </p>
                    <p className="break-all">
                      <code>{`Get-FileHash ${SITE_CONFIG.apkFileName} -Algorithm SHA256`}</code>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Install Band (full ink-black) */}
        <section
          id="install"
          className="scroll-mt-16 bg-ink pt-20 pb-24 text-paper-on-ink md:pt-28 md:pb-32"
        >
          <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <p
              aria-hidden="true"
              className="select-none font-display text-[clamp(5.5rem,22vw,21rem)] leading-[0.82] tracking-[-0.04em] text-paper-on-ink"
            >
              {SITE_CONFIG.appName}
            </p>

            <div className="mt-12 grid grid-cols-1 gap-10 md:mt-16 lg:grid-cols-12 lg:gap-12">
              <div data-reveal className="lg:col-span-6">
                <h2 className="font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-normal leading-[1.04] tracking-[-0.02em] text-paper-on-ink">
                  {t.install.heading}
                </h2>
                <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.65] text-paper-on-ink-secondary sm:text-[16px]">
                  {t.install.description}
                </p>
                <p className="mt-5 font-mono text-[13px] text-paper-on-ink-muted tabular-nums">
                  {`v${SITE_CONFIG.version} · ${SITE_CONFIG.minAndroid} · ${SITE_CONFIG.apkSizeLabel} · ${t.footer.licenseLabel}`}
                </p>
              </div>

              <div
                data-reveal
                style={{ "--i": 1 } as CSSProperties}
                className="flex flex-col items-start lg:col-span-6"
              >
                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                  <a
                    href={SITE_CONFIG.apkDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-[4px] bg-paper px-7 font-sans text-[14px] font-medium text-ink transition-colors hover:bg-paper-lift active:scale-[0.99] ${FOCUS_OUTLINE_ON_INK}`}
                  >
                    <DownloadIcon />
                    <span>{`${t.install.downloadCta} (v${SITE_CONFIG.version})`}</span>
                  </a>

                  <a
                    href={SITE_CONFIG.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-[4px] border border-paper/25 px-7 font-sans text-[14px] font-medium text-paper-on-ink transition-colors hover:bg-ink-surface-hover active:scale-[0.99] ${FOCUS_OUTLINE_ON_INK}`}
                  >
                    <span>{t.install.sourceCta}</span>
                    <ExternalLinkIcon />
                  </a>
                </div>

                <div className="mt-10 max-w-[52ch]">
                  <h3 className="font-sans text-[14px] font-medium text-paper-on-ink">
                    {t.install.upgradeNote.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-[1.65] text-paper-on-ink-secondary">
                    {t.install.upgradeNote.body}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Unified Footer inside the #111110 closing band */}
      <footer className="bg-ink pb-12 text-paper-on-ink md:pb-16">
        <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-3 border-t border-rule-on-ink pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[14px] text-paper-on-ink-muted">
              {`${SITE_CONFIG.appName} · © 2026 ${SITE_CONFIG.creator} · ${t.footer.licenseLabel}`}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[44px] items-center px-1 text-[14px] text-paper-on-ink-muted transition-colors hover:text-paper-on-ink ${FOCUS_OUTLINE_ON_INK}`}
              >
                {t.footer.githubLabel}
              </a>
              <a
                href={SITE_CONFIG.licenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[44px] items-center px-1 text-[14px] text-paper-on-ink-muted transition-colors hover:text-paper-on-ink ${FOCUS_OUTLINE_ON_INK}`}
              >
                {t.footer.licenseLabel}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
