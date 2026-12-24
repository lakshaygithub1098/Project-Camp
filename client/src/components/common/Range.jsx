// Flat shapes keep the workspace banner and sign-in art lightweight.
export function Range({ className = '' }) {
  return (
    <svg
      viewBox="0 0 560 212"
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden
      className={className}
    >
      <circle cx="408" cy="86" r="54" fill="#ecb22e" />
      <path
        fill="#fff"
        opacity=".82"
        d="M320 74a14 14 0 0 1 14-12 23 23 0 0 1 44 2q17 0 18 10zM164 110q2-9 12-9a17 17 0 0 1 32 0q9 0 12 9z"
      />
      <path fill="#bd97cb" d="M62 212 193 128l44 24L369 86l39 34 79-61 73 44v109z" />
      <path fill="#8d5296" d="M82 212 269 59l40 38 12-6 121 121z" />
      <path fill="#692d75" d="m269 59 40 38 12-6 121 121H292z" />
      <path
        fill="#fff"
        d="m207 110 62-51 40 38 12-6 21 21-24-9-15 10-29-27-13 17-7-7-31 24 9-20z"
      />
      <path fill="#753381" d="m253 212 87-62 29 7 125-116 66 65v106z" />
      <path fill="#4a154b" d="m494 41 66 65v106H448z" />
      <path fill="#fff" d="m424 106 70-65 51 50-28-11 7 15-30-28-23 31 3-18-36 33 6-16z" />
      <path fill="#e01e5a" d="M266 30h4v30h-4zm4 0 28 7-28 8z" />
      <path fill="#36c5f0" d="M53 212q132-60 212-38t184 38z" />
      <path fill="#2eb67d" d="M204 212q146-58 228-50t128-41v91z" />
      <path fill="#007a5a" d="M302 212q52-34 124-24t134-30v54z" />
      <path fill="#350d36" d="M348 212q80-24 126-15t86-14v29z" />
      <g fill="#350d36">
        {[
          [170, 197, 0.7],
          [194, 193, 1],
          [214, 191, 0.6],
          [447, 196, 0.65],
          [470, 199, 1.2],
          [509, 194, 1.55],
          [540, 190, 1],
        ].map(([x, y, k]) => (
          <path
            key={x}
            transform={`translate(${x} ${y}) scale(${k})`}
            d="M-2 3v-11h-14l11-19h-7l12-27 12 27H5L16-8H2V3Z"
          />
        ))}
      </g>
      <path
        stroke="#7e4b88"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        d="M154 63q6 0 9 6 4-7 10-6m8-18q4-1 7 4 2-5 7-5m150-14q3-1 6 3 2-4 6-4"
      />
    </svg>
  );
}
