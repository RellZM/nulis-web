"use client";

import styles from "./NulisLogoAnimation.module.css";

export interface NulisLogoAnimationProps {
  className?: string;
  svgClassName?: string;
}

export default function NulisLogoAnimation({
  className,
  svgClassName,
}: NulisLogoAnimationProps = {}) {
  return (
    <div className={className ?? "flex flex-col items-center"}>
      <svg
        viewBox="-56 0 400 264"
        className={
          svgClassName ?? "w-[260px] sm:w-[310px] lg:w-[340px] h-auto select-none"
        }
        role="img"
        aria-label="Nulis"
      >
        <g
          id="wordmark"
          fill="none"
          stroke="var(--ink, #111110)"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            id="letter-N"
            className={`${styles.stroke} ${styles.letterN}`}
            pathLength={1}
            d="M 63 234 L 69 189 L 86 237 L 96 183"
          />
          <path
            id="letter-u"
            className={`${styles.stroke} ${styles.letterU}`}
            pathLength={1}
            d="M 105 198 L 106 224 C 107 236 125 236 129 222 L 129 198"
          />
          <path
            id="letter-L"
            className={`${styles.stroke} ${styles.letterL}`}
            pathLength={1}
            d="M 146 186 L 151 231 L 172 224"
          />
          <path
            id="letter-i-stem"
            className={`${styles.stroke} ${styles.letterIStem}`}
            pathLength={1}
            d="M 171 188 L 180 229"
          />
          <circle
            id="letter-i-dot"
            className={styles.letterIDot}
            cx={168.5}
            cy={177.5}
            r={3.1}
            fill="var(--ink, #111110)"
            stroke="none"
          />
          <path
            id="letter-S"
            className={`${styles.stroke} ${styles.letterS}`}
            pathLength={1}
            d="M 217 174 C 207 172 195 178 195 193 C 195 204 205 206 211 214 C 216 221 214 230 205 231 C 200 231 198 228 198 225"
          />
        </g>

        <g id="pencil" className={styles.pencil}>
          <path
            d="M 0 0 L 8 -38 L 80 -115 Q 94 -111 107 -101 L 55 -35 Z"
            fill="var(--paper, #F7F6F2)"
            stroke="var(--ink, #111110)"
            strokeWidth={5.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M 8 -38 Q 31 -35 55 -35"
            fill="none"
            stroke="var(--ink, #111110)"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <path
            d="M 0 0 L 5 -20 Q 13 -18 22 -16 Z"
            fill="var(--ink, #111110)"
            stroke="none"
          />
          <path
            d="M 54 -91 Q 38 -75 29 -57 Q 37 -56 44 -69 Q 53 -82 54 -91 Z"
            fill="var(--ink, #111110)"
            stroke="none"
          />
        </g>
      </svg>
    </div>
  );
}
