import type { ReactNode } from "react";
import type { Locale } from "@/lib/content";

interface IllustrationProps {
  locale: Locale;
}

function IllustrationFrame({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[12px] border border-rule/90 bg-paper-subtle/75 p-4 shadow-[0_1px_3px_rgba(20,20,19,0.03)] sm:p-5">
      {children}
    </div>
  );
}

export function WritingCanvasIllustration({ locale }: IllustrationProps) {
  const noteLabel = locale === "id" ? "Catatan" : "Notes";
  const savedLabel = locale === "id" ? "Tersimpan" : "Saved";

  return (
    <IllustrationFrame>
      <svg
        viewBox="0 0 440 310"
        className="h-auto w-full select-none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <pattern
            id="wc-dots"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="8"
              cy="8"
              r="0.9"
              fill="var(--rule-strong)"
              fillOpacity="0.65"
            />
          </pattern>
        </defs>

        {/* Tablet / page frame */}
        <rect
          x="16"
          y="14"
          width="408"
          height="282"
          rx="10"
          fill="var(--paper-pure)"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />

        {/* Dotted canvas surface */}
        <rect
          x="17"
          y="55"
          width="406"
          height="240"
          rx="9"
          fill="url(#wc-dots)"
        />

        {/* Top toolbar chrome */}
        <path
          d="M 16 24 A 10 10 0 0 1 26 14 H 414 A 10 10 0 0 1 424 24 V 54 H 16 Z"
          fill="var(--paper)"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />
        <line
          x1="16"
          y1="54"
          x2="424"
          y2="54"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Back arrow + document label */}
        <path
          d="M 38 30 L 33 34.5 L 38 39"
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="48"
          y="38.5"
          className="font-serif"
          fontSize="12.5"
          fill="var(--ink)"
        >
          {noteLabel}
        </text>

        {/* Center pill toolbar */}
        <rect
          x="122"
          y="21"
          width="184"
          height="26"
          rx="13"
          fill="var(--paper-pure)"
          stroke="var(--rule-strong)"
          strokeWidth="0.9"
        />

        {/* 1. Pen (active) */}
        <circle cx="144" cy="34" r="10.5" fill="var(--ink)" />
        <path
          d="M 140 39 L 141.5 34.5 L 147.2 28.8 L 149.2 30.8 L 143.5 36.5 Z"
          fill="none"
          stroke="var(--paper-pure)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* 2. Pencil */}
        <path
          d="M 174 39 L 175.4 34.6 L 181 29 L 183 31 L 177.4 36.6 Z"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line
          x1="175.8"
          y1="34.2"
          x2="177.8"
          y2="36.2"
          stroke="var(--ink-secondary)"
          strokeWidth="1"
        />

        {/* 3. Highlighter */}
        <path
          d="M 208 38.5 L 210 32.5 L 215.5 28 L 218.2 30.7 L 213.7 36.2 L 208 38.5 Z"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line
          x1="206.5"
          y1="39.8"
          x2="213.5"
          y2="39.8"
          stroke="var(--ink-muted)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* 4. Eraser */}
        <path
          d="M 240.5 37.2 L 245.8 31.2 A 1.5 1.5 0 0 1 247.9 31 L 251.2 33.9 A 1.5 1.5 0 0 1 251.4 36 L 247.6 39.8 H 242 Z"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line
          x1="243.5"
          y1="34.2"
          x2="247.6"
          y2="37.8"
          stroke="var(--ink-secondary)"
          strokeWidth="1"
        />

        {/* 5. Lasso */}
        <ellipse
          cx="281"
          cy="34"
          rx="6.2"
          ry="4.5"
          transform="rotate(-14 281 34)"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.2"
          strokeDasharray="2.5 2"
        />
        <path
          d="M 278.5 38.2 C 278 40.2 281.5 40.8 282.5 39"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Undo / Redo */}
        <g
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M 374 32 H 366 C 362.5 32 362.5 37.5 366 37.5 H 370" />
          <path d="M 368.5 29.3 L 365.5 32 L 368.5 34.7" />
          <path d="M 392 32 H 400 C 403.5 32 403.5 37.5 400 37.5 H 396" />
          <path d="M 397.5 29.3 L 400.5 32 L 397.5 34.7" />
        </g>

        {/* Highlighted handwritten heading + lines */}
        <rect
          x="38"
          y="78"
          width="118"
          height="13"
          rx="2"
          fill="var(--ink)"
          fillOpacity="0.085"
        />
        <g
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Heading script */}
          <path
            strokeWidth="1.8"
            d="M 42 89 C 45 77 49 77 50 88 C 52 82 57 79 60 85 C 63 89 67 80 71 84 C 74 87 77 80 82 86 C 85 88 88 79 92 84 C 95 88 99 81 104 86 C 107 88 111 82 115 86 C 119 88 125 80 129 85 C 133 88 139 81 146 84"
          />
          {/* Body line 1 */}
          <path
            strokeWidth="1.25"
            stroke="var(--ink-secondary)"
            d="M 42 108 C 47 101 51 112 56 105 C 60 100 63 111 69 104 C 74 99 78 110 84 106 C 89 102 93 110 99 105 C 104 102 109 108 116 104 C 122 101 127 109 134 105 C 141 101 148 107 156 104 C 162 102 169 107 177 105 C 183 103 190 108 197 104"
          />
          {/* Body line 2 */}
          <path
            strokeWidth="1.25"
            stroke="var(--ink-secondary)"
            d="M 42 126 C 48 121 52 129 58 123 C 64 119 67 129 73 125 C 79 121 84 128 90 123 C 96 120 101 128 108 124 C 114 120 120 127 128 124 C 135 121 143 127 152 123"
          />
          <circle cx="88" cy="117" r="1" fill="var(--ink-secondary)" stroke="none" />
          <circle cx="130" cy="99" r="1" fill="var(--ink-secondary)" stroke="none" />
        </g>

        {/* Pencil textured hatching sketch */}
        <g>
          <path
            d="M 48 214 Q 68 158 106 164 Q 144 170 156 218 Z"
            fill="var(--paper-subtle)"
            stroke="var(--ink-graphite)"
            strokeWidth="1.1"
            strokeDasharray="1.5 0.5"
          />
          <g
            stroke="var(--ink-graphite)"
            strokeLinecap="round"
            strokeWidth="0.95"
          >
            <line x1="60" y1="208" x2="82" y2="174" strokeOpacity="0.32" />
            <line x1="70" y1="210" x2="96" y2="168" strokeOpacity="0.4" />
            <line x1="80" y1="212" x2="108" y2="167" strokeOpacity="0.45" />
            <line x1="90" y1="213" x2="118" y2="169" strokeOpacity="0.52" />
            <line x1="101" y1="214" x2="127" y2="173" strokeOpacity="0.58" />
            <line x1="112" y1="215" x2="135" y2="179" strokeOpacity="0.48" />
            <line x1="123" y1="216" x2="142" y2="188" strokeOpacity="0.4" />
            <line x1="134" y1="216" x2="148" y2="198" strokeOpacity="0.32" />
            {/* Cross-hatch base shadow */}
            <line x1="56" y1="212" x2="148" y2="212" strokeOpacity="0.28" />
            <line x1="64" y1="205" x2="140" y2="205" strokeOpacity="0.2" />
            <line x1="72" y1="198" x2="132" y2="198" strokeOpacity="0.18" />
          </g>
          <text
            x="48"
            y="233"
            className="font-mono"
            fontSize="9"
            fill="var(--ink-graphite)"
          >
            Pencil · 80%
          </text>
        </g>

        {/* Auto-shape snapped box with anchor handles */}
        <g>
          <text
            x="246"
            y="76"
            className="font-mono"
            fontSize="9"
            fill="var(--ink-graphite)"
          >
            Auto-shape · 0.5 s
          </text>
          <rect
            x="246"
            y="84"
            width="150"
            height="76"
            rx="2"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.35"
          />
          {/* Corner anchor handles */}
          <rect
            x="243"
            y="81"
            width="6"
            height="6"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          <rect
            x="393"
            y="81"
            width="6"
            height="6"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          <rect
            x="243"
            y="157"
            width="6"
            height="6"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          <rect
            x="393"
            y="157"
            width="6"
            height="6"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          {/* Top midpoint handle */}
          <circle
            cx="321"
            cy="84"
            r="2.7"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.1"
          />

          {/* Snapped geometric shapes inside */}
          <circle
            cx="284"
            cy="122"
            r="17"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.25"
          />
          <line
            x1="308"
            y1="122"
            x2="331"
            y2="122"
            stroke="var(--ink-muted)"
            strokeWidth="1.2"
          />
          <path
            d="M 326 118 L 332 122 L 326 126"
            fill="none"
            stroke="var(--ink-muted)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon
            points="357,104 377,138 337,138"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        </g>

        {/* Dashed Lasso selection area */}
        <g>
          <path
            d="M 218 196 C 216 184 252 181 304 182 C 358 183 398 186 399 208 C 400 232 392 252 356 254 C 312 256 244 255 224 246 C 210 239 220 212 218 196 Z"
            fill="var(--ink)"
            fillOpacity="0.035"
            stroke="var(--ink-secondary)"
            strokeWidth="1.2"
            strokeDasharray="4.5 3.5"
          />
          {/* Selected ink strokes */}
          <g
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 244 214 C 249 201 255 222 262 206 C 266 198 271 218 278 208 C 283 202 289 216 297 207 C 304 201 312 217 319 209 C 327 202 335 214 344 207 C 351 202 359 212 368 207" />
            <path
              strokeWidth="1.15"
              stroke="var(--ink-secondary)"
              d="M 246 233 C 254 228 263 236 273 230 C 282 225 292 236 303 231 C 314 226 324 235 337 229"
            />
          </g>
          <text
            x="362"
            y="246"
            className="font-mono"
            fontSize="8.5"
            fill="var(--ink-muted)"
          >
            Lasso
          </text>
        </g>

        {/* Bottom subtle status bar */}
        <g>
          {/* 3 size presets */}
          <circle cx="38" cy="276" r="2" fill="var(--ink-graphite)" />
          <circle cx="51" cy="276" r="3.2" fill="var(--ink)" />
          <circle cx="66" cy="276" r="4.5" fill="var(--ink-graphite)" />
          <text
            x="84"
            y="279"
            className="font-mono"
            fontSize="9"
            fill="var(--ink-graphite)"
          >
            #141413
          </text>

          {/* Auto-save status */}
          <circle cx="342" cy="276" r="2.2" fill="var(--ink-graphite)" />
          <text
            x="350"
            y="279"
            className="font-mono"
            fontSize="9"
            fill="var(--ink-graphite)"
          >
            {savedLabel}
          </text>
        </g>
      </svg>
    </IllustrationFrame>
  );
}

export function NotebooksShelfIllustration({ locale }: IllustrationProps) {
  const tabOne = locale === "id" ? "Kuliah" : "Lectures";
  const tabTwo = locale === "id" ? "Sketsa" : "Sketches";
  const folderLabel = locale === "id" ? "Folder · Arsip" : "Folder · Archive";
  const coverBlank = locale === "id" ? "Polos" : "Blank";
  const coverGrid = locale === "id" ? "Kotak" : "Grid";
  const coverLined = locale === "id" ? "Bergaris" : "Lined";
  const shelfSpec =
    locale === "id"
      ? "A7–A3 · 9 Template · 40 Cover"
      : "A7–A3 · 9 Templates · 40 Covers";

  return (
    <IllustrationFrame>
      <svg
        viewBox="0 0 440 310"
        className="h-auto w-full select-none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <pattern
            id="ns-grid"
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 9 0 L 0 0 0 9"
              fill="none"
              stroke="var(--rule-strong)"
              strokeWidth="0.6"
              strokeOpacity="0.8"
            />
          </pattern>
          <clipPath id="ns-grid-cover">
            <rect x="148" y="112" width="60" height="118" />
          </clipPath>
        </defs>

        {/* Outer shelf frame */}
        <rect
          x="16"
          y="14"
          width="408"
          height="282"
          rx="10"
          fill="var(--paper-pure)"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />

        {/* Top tab bar background */}
        <path
          d="M 16 24 A 10 10 0 0 1 26 14 H 414 A 10 10 0 0 1 424 24 V 50 H 16 Z"
          fill="var(--paper-subtle)"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />
        <line
          x1="16"
          y1="50"
          x2="424"
          y2="50"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Active notebook tab */}
        <path
          d="M 32 50 V 27 A 5 5 0 0 1 37 22 H 124 A 5 5 0 0 1 129 27 V 50"
          fill="var(--paper-pure)"
          stroke="var(--rule-strong)"
          strokeWidth="1"
        />
        <line
          x1="33"
          y1="50"
          x2="128"
          y2="50"
          stroke="var(--paper-pure)"
          strokeWidth="2"
        />
        <circle cx="46" cy="36" r="2.2" fill="var(--ink)" />
        <text
          x="56"
          y="39.5"
          className="font-sans"
          fontSize="11"
          fontWeight="500"
          fill="var(--ink)"
        >
          {tabOne}
        </text>

        {/* Inactive tab 2 */}
        <path
          d="M 135 50 V 29 A 4 4 0 0 1 139 25 H 215 A 4 4 0 0 1 219 29 V 50"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />
        <text
          x="151"
          y="39.5"
          className="font-sans"
          fontSize="11"
          fill="var(--ink-muted)"
        >
          {tabTwo}
        </text>

        {/* Inactive tab 3: PDF */}
        <path
          d="M 225 50 V 29 A 4 4 0 0 1 229 25 H 283 A 4 4 0 0 1 287 29 V 50"
          fill="var(--paper)"
          stroke="var(--rule)"
          strokeWidth="1"
        />
        <text
          x="244"
          y="39.5"
          className="font-mono"
          fontSize="10.5"
          fill="var(--ink-muted)"
        >
          PDF
        </text>

        {/* Plus button on right of tab bar */}
        <g stroke="var(--ink-muted)" strokeWidth="1.35" strokeLinecap="round">
          <line x1="398" y1="30" x2="398" y2="40" />
          <line x1="393" y1="35" x2="403" y2="35" />
        </g>

        {/* Subtle folder bar + search icon */}
        <g>
          <path
            d="M 38 71 H 45 L 47 73.5 H 55 V 82 H 38 Z"
            fill="none"
            stroke="var(--ink-secondary)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <text
            x="62"
            y="80"
            className="font-sans"
            fontSize="10"
            fill="var(--ink-secondary)"
          >
            {folderLabel}
          </text>
          {/* Magnifier */}
          <circle
            cx="393"
            cy="75.5"
            r="4.2"
            fill="none"
            stroke="var(--ink-graphite)"
            strokeWidth="1.15"
          />
          <line
            x1="396.2"
            y1="78.7"
            x2="399.5"
            y2="82"
            stroke="var(--ink-graphite)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Subtle folder tab backplate tucked behind notebooks 1 & 2 */}
        <path
          d="M 33 236 V 104 A 4 4 0 0 1 37 100 H 89 L 95 106 H 217 A 4 4 0 0 1 221 110 V 236 Z"
          fill="var(--paper-subtle)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Notebook 1 — Polos (Blank) + Favorite star */}
        <g>
          {/* Stacked page edge */}
          <rect
            x="44"
            y="115"
            width="75"
            height="121"
            rx="2.5"
            fill="var(--paper-inset)"
            stroke="var(--rule-strong)"
            strokeWidth="0.9"
          />
          {/* Main cover */}
          <rect
            x="41"
            y="112"
            width="75"
            height="122"
            rx="2.5"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          {/* Spine */}
          <path
            d="M 43.5 112 H 53 V 234 H 43.5 A 2.5 2.5 0 0 1 41 231.5 V 114.5 A 2.5 2.5 0 0 1 43.5 112 Z"
            fill="var(--paper-inset)"
            stroke="var(--ink)"
            strokeWidth="0.9"
          />
          <line
            x1="46"
            y1="130"
            x2="50"
            y2="130"
            stroke="var(--ink-graphite)"
            strokeWidth="0.8"
          />
          <line
            x1="46"
            y1="216"
            x2="50"
            y2="216"
            stroke="var(--ink-graphite)"
            strokeWidth="0.8"
          />
          {/* Title band */}
          <line
            x1="64"
            y1="158"
            x2="103"
            y2="158"
            stroke="var(--ink)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <line
            x1="64"
            y1="168"
            x2="92"
            y2="168"
            stroke="var(--rule-strong)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* Favorite star */}
          <polygon
            points="102,123 103.6,127.2 108,127.5 104.6,130.3 105.7,134.6 102,132.2 98.3,134.6 99.4,130.3 96,127.5 100.4,127.2"
            fill="var(--ink)"
          />
          <text
            x="78.5"
            y="254"
            textAnchor="middle"
            className="font-mono"
            fontSize="9.5"
            fill="var(--ink-secondary)"
          >
            {coverBlank}
          </text>
        </g>

        {/* Notebook 2 — Kotak (Grid) */}
        <g>
          <rect
            x="138"
            y="115"
            width="75"
            height="121"
            rx="2.5"
            fill="var(--paper-inset)"
            stroke="var(--rule-strong)"
            strokeWidth="0.9"
          />
          <rect
            x="135"
            y="112"
            width="75"
            height="122"
            rx="2.5"
            fill="var(--paper-subtle)"
            stroke="var(--ink-secondary)"
            strokeWidth="1.15"
          />
          <rect
            x="148"
            y="112"
            width="60"
            height="118"
            fill="url(#ns-grid)"
            clipPath="url(#ns-grid-cover)"
          />
          {/* Spine */}
          <path
            d="M 137.5 112 H 147 V 234 H 137.5 A 2.5 2.5 0 0 1 135 231.5 V 114.5 A 2.5 2.5 0 0 1 137.5 112 Z"
            fill="var(--rule-strong)"
            stroke="var(--ink-secondary)"
            strokeWidth="0.9"
          />
          {/* Label plate */}
          <rect
            x="156"
            y="142"
            width="45"
            height="32"
            rx="2"
            fill="var(--paper-pure)"
            stroke="var(--rule-strong)"
            strokeWidth="0.9"
          />
          <line
            x1="163"
            y1="154"
            x2="194"
            y2="154"
            stroke="var(--ink-secondary)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <line
            x1="163"
            y1="162"
            x2="186"
            y2="162"
            stroke="var(--rule-strong)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <text
            x="172.5"
            y="254"
            textAnchor="middle"
            className="font-mono"
            fontSize="9.5"
            fill="var(--ink-secondary)"
          >
            {coverGrid}
          </text>
        </g>

        {/* Notebook 3 — Cornell (dark cover contrast) */}
        <g>
          <rect
            x="232"
            y="115"
            width="75"
            height="121"
            rx="2.5"
            fill="var(--rule-strong)"
            stroke="var(--ink-muted)"
            strokeWidth="0.9"
          />
          <rect
            x="229"
            y="112"
            width="75"
            height="122"
            rx="2.5"
            fill="var(--ink)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          {/* Dark spine */}
          <path
            d="M 231.5 112 H 241 V 234 H 231.5 A 2.5 2.5 0 0 1 229 231.5 V 114.5 A 2.5 2.5 0 0 1 231.5 112 Z"
            fill="var(--ink-hover)"
          />
          <line
            x1="241"
            y1="112"
            x2="241"
            y2="234"
            stroke="var(--paper)"
            strokeOpacity="0.22"
            strokeWidth="0.8"
          />
          {/* Light Cornell hairline layout */}
          <g
            stroke="var(--paper)"
            strokeOpacity="0.58"
            strokeWidth="0.8"
            fill="none"
          >
            <rect x="249" y="128" width="46" height="88" rx="1.5" />
            <line x1="249" y1="142" x2="295" y2="142" />
            <line x1="264" y1="142" x2="264" y2="198" />
            <line x1="249" y1="198" x2="295" y2="198" />
            <line
              x1="269"
              y1="154"
              x2="290"
              y2="154"
              strokeOpacity="0.38"
            />
            <line
              x1="269"
              y1="166"
              x2="287"
              y2="166"
              strokeOpacity="0.38"
            />
            <line
              x1="269"
              y1="178"
              x2="290"
              y2="178"
              strokeOpacity="0.38"
            />
          </g>
          {/* Small bookmark notch */}
          <path
            d="M 288 112 V 122 L 292 119 L 296 122 V 112 Z"
            fill="var(--paper)"
            fillOpacity="0.85"
          />
          <text
            x="266.5"
            y="254"
            textAnchor="middle"
            className="font-mono"
            fontSize="9.5"
            fill="var(--ink-secondary)"
          >
            Cornell
          </text>
        </g>

        {/* Notebook 4 — Bergaris (Lined) */}
        <g>
          <rect
            x="326"
            y="115"
            width="75"
            height="121"
            rx="2.5"
            fill="var(--paper-inset)"
            stroke="var(--rule-strong)"
            strokeWidth="0.9"
          />
          <rect
            x="323"
            y="112"
            width="75"
            height="122"
            rx="2.5"
            fill="var(--paper)"
            stroke="var(--ink-secondary)"
            strokeWidth="1.15"
          />
          {/* Spine */}
          <path
            d="M 325.5 112 H 335 V 234 H 325.5 A 2.5 2.5 0 0 1 323 231.5 V 114.5 A 2.5 2.5 0 0 1 325.5 112 Z"
            fill="var(--paper-inset)"
            stroke="var(--ink-secondary)"
            strokeWidth="0.9"
          />
          {/* Lined pattern + margin */}
          <line
            x1="347"
            y1="114"
            x2="347"
            y2="232"
            stroke="var(--rule-strong)"
            strokeWidth="0.8"
          />
          <g stroke="var(--rule-strong)" strokeWidth="0.75">
            <line x1="336" y1="132" x2="396" y2="132" />
            <line x1="336" y1="146" x2="396" y2="146" />
            <line x1="336" y1="160" x2="396" y2="160" />
            <line x1="336" y1="174" x2="396" y2="174" />
            <line x1="336" y1="188" x2="396" y2="188" />
            <line x1="336" y1="202" x2="396" y2="202" />
            <line x1="336" y1="216" x2="396" y2="216" />
          </g>
          <text
            x="360.5"
            y="254"
            textAnchor="middle"
            className="font-mono"
            fontSize="9.5"
            fill="var(--ink-secondary)"
          >
            {coverLined}
          </text>
        </g>

        {/* Shelf line */}
        <line
          x1="28"
          y1="236.5"
          x2="412"
          y2="236.5"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />
        <line
          x1="28"
          y1="239.5"
          x2="412"
          y2="239.5"
          stroke="var(--rule)"
          strokeWidth="0.8"
        />

        {/* Bottom spec footer */}
        <line
          x1="28"
          y1="268"
          x2="412"
          y2="268"
          stroke="var(--rule)"
          strokeWidth="0.8"
        />
        <text
          x="220"
          y="284"
          textAnchor="middle"
          className="font-mono"
          fontSize="9"
          fill="var(--ink-graphite)"
        >
          {shelfSpec}
        </text>
      </svg>
    </IllustrationFrame>
  );
}

export function StylusGesturesIllustration({ locale }: IllustrationProps) {
  const buttonTitle = locale === "id" ? "Tombol samping" : "Side button";
  const buttonToggle = locale === "id" ? "Pena ⇄ Penghapus" : "Pen ⇄ Eraser";
  const pinchLabel = locale === "id" ? "2 jari" : "2 fingers";

  return (
    <IllustrationFrame>
      <svg
        viewBox="0 0 440 310"
        className="h-auto w-full select-none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <pattern
            id="sg-hatch"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(42)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="var(--ink-graphite)"
              strokeWidth="1"
              strokeOpacity="0.28"
            />
          </pattern>
          <clipPath id="sg-canvas-clip">
            <rect x="16" y="14" width="408" height="282" rx="10" />
          </clipPath>
        </defs>

        {/* Outer canvas frame */}
        <rect
          x="16"
          y="14"
          width="408"
          height="282"
          rx="10"
          fill="var(--paper-pure)"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />

        <g clipPath="url(#sg-canvas-clip)">
          {/* Ruled paper lines */}
          <g stroke="var(--rule)" strokeWidth="0.8">
            <line x1="16" y1="44" x2="424" y2="44" />
            <line x1="16" y1="68" x2="424" y2="68" />
            <line x1="16" y1="92" x2="424" y2="92" />
            <line x1="16" y1="116" x2="424" y2="116" />
            <line x1="16" y1="140" x2="424" y2="140" />
            <line x1="16" y1="164" x2="424" y2="164" />
            <line x1="16" y1="188" x2="424" y2="188" />
            <line x1="16" y1="212" x2="424" y2="212" />
            <line x1="16" y1="236" x2="424" y2="236" />
            <line x1="16" y1="260" x2="424" y2="260" />
            <line x1="16" y1="284" x2="424" y2="284" />
          </g>
          {/* Left vertical margin rule */}
          <line
            x1="54"
            y1="14"
            x2="54"
            y2="296"
            stroke="var(--rule-strong)"
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />

          {/* Palm rejection hatched corner zone */}
          <path
            d="M 244 296 Q 248 220 318 206 Q 374 195 424 202 V 296 Z"
            fill="url(#sg-hatch)"
          />
          <path
            d="M 244 296 Q 248 220 318 206 Q 374 195 424 202"
            fill="none"
            stroke="var(--rule-strong)"
            strokeWidth="1.2"
            strokeDasharray="4.5 3.5"
          />
          <rect
            x="270"
            y="246"
            width="136"
            height="26"
            rx="13"
            fill="var(--paper-pure)"
            stroke="var(--rule-strong)"
            strokeWidth="1"
          />
          <text
            x="338"
            y="262.5"
            textAnchor="middle"
            className="font-mono"
            fontSize="9.5"
            fill="var(--ink-secondary)"
          >
            Palm rejection · 0.5 s
          </text>
        </g>

        {/* Active handwritten stroke leading straight to the nib */}
        <path
          d="M 70 158 C 76 138 82 166 91 146 C 98 132 103 163 113 149 C 120 139 125 162 134 148 C 141 138 147 161 157 148 C 165 138 172 159 182 150 C 190 143 197 157 205 153"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="144" cy="134" r="1.4" fill="var(--ink)" />

        {/* Subtle previous ink line above */}
        <path
          d="M 70 133 C 77 124 85 137 94 127 C 102 120 110 136 121 128 C 131 122 140 135 151 129 C 159 124 166 132 174 129"
          fill="none"
          stroke="var(--ink-muted)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        {/* Slanted stylus (sketch aesthetic matching Nulis logo) */}
        <g transform="translate(206 152) rotate(38)">
          {/* Nib body */}
          <path
            d="M 0 0 L -7.5 -25 L 7.5 -25 Z"
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Dark nib tip */}
          <path d="M 0 0 L -3.6 -12 Q 0 -10.5 3.6 -12 Z" fill="var(--ink)" />
          {/* Barrel */}
          <path
            d="M -7.5 -25 V -130 A 7.5 7.5 0 0 1 7.5 -130 V -25 Z"
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Eraser end seam */}
          <line
            x1="-7"
            y1="-124"
            x2="7"
            y2="-124"
            stroke="var(--ink)"
            strokeWidth="1.2"
          />
          {/* Subtle barrel graphite shading */}
          <path
            d="M 2.5 -34 V -116"
            stroke="var(--ink-graphite)"
            strokeWidth="1.2"
            strokeOpacity="0.38"
            strokeLinecap="round"
          />
          {/* Side button */}
          <rect
            x="-10.5"
            y="-82"
            width="3.6"
            height="28"
            rx="1.8"
            fill="var(--ink)"
          />
        </g>

        {/* Side button callout + leader line */}
        <g>
          <polyline
            points="182,66 218,66 239,88"
            fill="none"
            stroke="var(--ink-secondary)"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="241" cy="90" r="2.6" fill="var(--ink)" />
          <rect
            x="34"
            y="43"
            width="148"
            height="46"
            rx="6"
            fill="var(--paper)"
            stroke="var(--rule-strong)"
            strokeWidth="1.1"
          />
          <text
            x="46"
            y="61"
            className="font-mono"
            fontSize="9"
            fill="var(--ink-graphite)"
          >
            {buttonTitle}
          </text>
          <text
            x="46"
            y="78"
            className="font-sans"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--ink)"
          >
            {buttonToggle}
          </text>
        </g>

        {/* Pinch hint + mono zoom indicator */}
        <g>
          {/* Minimal 2-finger pinch mark */}
          <circle
            cx="40"
            cy="226"
            r="4.2"
            fill="var(--paper)"
            stroke="var(--ink-graphite)"
            strokeWidth="1.1"
          />
          <circle
            cx="62"
            cy="214"
            r="4.2"
            fill="var(--paper)"
            stroke="var(--ink-graphite)"
            strokeWidth="1.1"
          />
          <line
            x1="44"
            y1="224"
            x2="58"
            y2="216"
            stroke="var(--ink-graphite)"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <text
            x="73"
            y="224"
            className="font-mono"
            fontSize="9"
            fill="var(--ink-graphite)"
          >
            {pinchLabel}
          </text>

          {/* Zoom pill */}
          <rect
            x="30"
            y="246"
            width="116"
            height="26"
            rx="13"
            fill="var(--paper)"
            stroke="var(--rule-strong)"
            strokeWidth="1.1"
          />
          <text
            x="88"
            y="262.5"
            textAnchor="middle"
            className="font-mono"
            fontSize="10"
            fill="var(--ink)"
          >
            50% – 500%
          </text>
        </g>
      </svg>
    </IllustrationFrame>
  );
}

export function PdfBackupIllustration({ locale }: IllustrationProps) {
  const exportLabel = locale === "id" ? "Ekspor" : "Export";
  const keepLabel = locale === "id" ? "Simpan" : "Keep";
  const intervalLabel = locale === "id" ? "Interval" : "Schedule";
  const intervalValue = locale === "id" ? "24 jam" : "24 hrs";

  return (
    <IllustrationFrame>
      <svg
        viewBox="0 0 440 310"
        className="h-auto w-full select-none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <clipPath id="pb-card-clip">
            <rect x="258" y="132" width="164" height="140" rx="8" />
          </clipPath>
        </defs>

        {/* Subtle stacked PDF sheet behind */}
        <rect
          x="44"
          y="24"
          width="244"
          height="268"
          rx="5"
          fill="var(--paper)"
          stroke="var(--rule-strong)"
          strokeWidth="1"
        />

        {/* Front imported PDF page */}
        <rect
          x="28"
          y="14"
          width="244"
          height="270"
          rx="5"
          fill="var(--paper-pure)"
          stroke="var(--ink)"
          strokeWidth="1.2"
        />

        {/* PDF page header */}
        <rect
          x="46"
          y="29"
          width="34"
          height="16"
          rx="3"
          fill="var(--paper-subtle)"
          stroke="var(--rule-strong)"
          strokeWidth="0.9"
        />
        <text
          x="63"
          y="40.5"
          textAnchor="middle"
          className="font-mono"
          fontSize="9"
          fontWeight="500"
          fill="var(--ink)"
        >
          PDF
        </text>
        <text
          x="252"
          y="40.5"
          textAnchor="end"
          className="font-mono"
          fontSize="9"
          fill="var(--ink-graphite)"
        >
          1 / 12
        </text>
        <line
          x1="46"
          y1="54"
          x2="254"
          y2="54"
          stroke="var(--rule)"
          strokeWidth="0.9"
        />

        {/* Subtle margin guide separating printed block from margin notes */}
        <line
          x1="208"
          y1="66"
          x2="208"
          y2="262"
          stroke="var(--rule)"
          strokeWidth="0.8"
          strokeDasharray="2.5 3"
        />

        {/* Printed wireframe title */}
        <line
          x1="46"
          y1="72"
          x2="178"
          y2="72"
          stroke="var(--ink-secondary)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1="46"
          y1="84"
          x2="122"
          y2="84"
          stroke="var(--ink-muted)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Soft highlighter band behind paragraph line */}
        <rect
          x="44"
          y="108"
          width="146"
          height="8.5"
          rx="1.5"
          fill="var(--ink)"
          fillOpacity="0.09"
        />

        {/* Paragraph 1 wireframe bars */}
        <g stroke="var(--rule-strong)" strokeWidth="2.1" strokeLinecap="round">
          <line x1="46" y1="102" x2="196" y2="102" />
          <line x1="46" y1="112" x2="188" y2="112" />
          <line x1="46" y1="122" x2="194" y2="122" />
          <line x1="46" y1="132" x2="162" y2="132" />
          <line x1="46" y1="142" x2="184" y2="142" />
        </g>

        {/* Handwritten underline below highlighted line */}
        <path
          d="M 46 116 C 72 117.5 112 115.5 148 117 C 166 117.8 180 116 190 117"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Inline PDF figure box */}
        <rect
          x="46"
          y="158"
          width="150"
          height="50"
          rx="3"
          fill="var(--paper-subtle)"
          stroke="var(--rule)"
          strokeWidth="0.9"
        />
        <polyline
          points="58,198 58,168"
          fill="none"
          stroke="var(--ink-graphite)"
          strokeWidth="0.9"
        />
        <polyline
          points="58,198 184,198"
          fill="none"
          stroke="var(--ink-graphite)"
          strokeWidth="0.9"
        />
        <path
          d="M 60 194 C 82 192 94 176 114 180 C 134 184 148 170 176 172"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Paragraph 2 wireframe bars */}
        <g stroke="var(--rule-strong)" strokeWidth="2.1" strokeLinecap="round">
          <line x1="46" y1="224" x2="192" y2="224" />
          <line x1="46" y1="234" x2="178" y2="234" />
          <line x1="46" y1="244" x2="196" y2="244" />
          <line x1="46" y1="254" x2="138" y2="254" />
        </g>

        {/* Hand-drawn annotation loop on paragraph 2 */}
        <ellipse
          cx="112"
          cy="234"
          rx="36"
          ry="9"
          transform="rotate(-2 112 234)"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.25"
        />

        {/* Handwritten margin annotations (right PDF margin) */}
        <g
          fill="none"
          stroke="var(--ink)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Bracket next to paragraph 1 */}
          <path
            strokeWidth="1.15"
            d="M 215 100 Q 219 100 219 105 V 126 Q 219 131 215 131"
          />
          {/* Short handwritten notes */}
          <path
            strokeWidth="1.2"
            d="M 225 108 C 229 102 233 111 238 105 C 242 102 246 110 252 106"
          />
          <path
            strokeWidth="1.1"
            stroke="var(--ink-secondary)"
            d="M 225 119 C 231 115 236 121 243 117 C 247 115 251 119 255 117"
          />
          {/* Star / asterisk mark */}
          <path strokeWidth="1.1" d="M 224 81 L 228 87 M 228 81 L 224 87 M 226 80 V 88" />
        </g>

        {/* Curved dashed arrow from PDF page to .zip card */}
        <path
          d="M 272 68 Q 340 68 340 124"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.15"
          strokeDasharray="3.5 3"
          strokeLinecap="round"
        />
        <path
          d="M 335.5 119 L 340 125 L 344.5 119"
          fill="none"
          stroke="var(--ink-secondary)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* .zip backup card */}
        <g>
          <rect
            x="258"
            y="132"
            width="164"
            height="140"
            rx="8"
            fill="var(--paper)"
          />
          {/* Card header band */}
          <g clipPath="url(#pb-card-clip)">
            <rect
              x="258"
              y="132"
              width="164"
              height="36"
              fill="var(--paper-subtle)"
            />
          </g>
          <line
            x1="258"
            y1="168"
            x2="422"
            y2="168"
            stroke="var(--rule)"
            strokeWidth="1"
          />
          <rect
            x="258"
            y="132"
            width="164"
            height="140"
            rx="8"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.25"
          />

          {/* Archive / zip icon */}
          <rect
            x="272"
            y="141"
            width="15"
            height="18"
            rx="2"
            fill="var(--paper-pure)"
            stroke="var(--ink)"
            strokeWidth="1.15"
          />
          <line
            x1="279.5"
            y1="143.5"
            x2="279.5"
            y2="152.5"
            stroke="var(--ink)"
            strokeWidth="1.2"
            strokeDasharray="1.8 1.5"
          />
          <rect
            x="277.5"
            y="153"
            width="4"
            height="3.5"
            rx="0.7"
            fill="var(--ink)"
          />

          <text
            x="295"
            y="153.5"
            className="font-mono"
            fontSize="10.2"
            fontWeight="500"
            fill="var(--ink)"
          >
            nulis-backup.zip
          </text>

          {/* Row 1: 200 DPI PDF */}
          <line
            x1="272"
            y1="202"
            x2="408"
            y2="202"
            stroke="var(--rule)"
            strokeWidth="0.9"
          />
          <text
            x="272"
            y="189"
            className="font-sans"
            fontSize="10"
            fill="var(--ink-muted)"
          >
            {exportLabel}
          </text>
          <text
            x="408"
            y="189"
            textAnchor="end"
            className="font-mono"
            fontSize="10"
            fontWeight="500"
            fill="var(--ink)"
          >
            200 DPI PDF
          </text>

          {/* Row 2: 7x auto */}
          <line
            x1="272"
            y1="236"
            x2="408"
            y2="236"
            stroke="var(--rule)"
            strokeWidth="0.9"
          />
          <text
            x="272"
            y="223"
            className="font-sans"
            fontSize="10"
            fill="var(--ink-muted)"
          >
            {keepLabel}
          </text>
          <text
            x="408"
            y="223"
            textAnchor="end"
            className="font-mono"
            fontSize="10"
            fontWeight="500"
            fill="var(--ink)"
          >
            7x auto
          </text>

          {/* Row 3: 24 jam / 24 hrs */}
          <text
            x="272"
            y="257"
            className="font-sans"
            fontSize="10"
            fill="var(--ink-muted)"
          >
            {intervalLabel}
          </text>
          <text
            x="408"
            y="257"
            textAnchor="end"
            className="font-mono"
            fontSize="10"
            fontWeight="500"
            fill="var(--ink)"
          >
            {intervalValue}
          </text>
        </g>
      </svg>
    </IllustrationFrame>
  );
}
