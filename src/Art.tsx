export function Art() {
  return (
    <svg className="art" viewBox="0 0 224 136" aria-hidden="true">
      <defs>
        <linearGradient id="paper" x2="0.2" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#e7effb" />
        </linearGradient>
        <linearGradient id="shield" x2="0.8" y2="1">
          <stop stopColor="#28c3aa" />
          <stop offset="1" stopColor="#047e78" />
        </linearGradient>
        <filter id="sh" x="-40%" y="-40%" width="180%" height="200%">
          <feDropShadow
            dx="0"
            dy="5"
            stdDeviation="4"
            floodColor="#154365"
            floodOpacity=".15"
          />
        </filter>
      </defs>
      <ellipse cx="112" cy="119" rx="81" ry="8" fill="#e5f2f3" />
      <g stroke="#65cabe" strokeWidth="3" strokeLinecap="round">
        <path d="M26 53v12m-6-6h12M181 18v8m-4-4h8" />
      </g>
      <circle cx="201" cy="77" r="3.5" fill="#94afdf" />
      <circle cx="59" cy="17" r="3" fill="#ffc369" />
      <g transform="rotate(11 143 65)" filter="url(#sh)">
        <path
          d="M110 13h41l22 22v67q0 9-9 9h-54q-9 0-9-9V22q0-9 9-9Z"
          fill="url(#paper)"
          stroke="#b6c9e4"
          strokeWidth="1.6"
        />
        <path d="M151 13v15q0 7 7 7h15" fill="#cadbf2" stroke="#b6c9e4" />
        <path
          d="M117 50h39m-39 11h32m-32 11h39m-39 11h24"
          strokeWidth="5"
          stroke="#9bb5d5"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(-12 85 74)" filter="url(#sh)">
        <rect
          x="39"
          y="36"
          width="91"
          height="75"
          rx="10"
          fill="white"
          stroke="#b5cce5"
          strokeWidth="1.5"
        />
        <rect x="46" y="43" width="77" height="55" rx="5" fill="#bde6f7" />
        <circle cx="103" cy="57" r="8" fill="#ffbf59" />
        <path
          d="M46 84L68 59Q71 56 74 60L107 98H51Q46 98 46 93Z"
          fill="#448d9b"
        />
        <path
          d="M68 98L98 70Q101 67 104 70L123 87V93Q123 98 118 98Z"
          fill="#6dbeaf"
        />
      </g>
      <g filter="url(#sh)">
        <path
          d="M147 62Q159 71 175 74V91Q175 112 147 125Q119 112 119 91V74Q134 71 147 62Z"
          fill="url(#shield)"
          stroke="white"
          strokeWidth="4"
        />
        <path
          d="m135 92 8 8 16-17"
          stroke="white"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
