/** Estrellas en posiciones fijas: [x, y, radio] */
const STARS = [
  [40, 210, 1],
  [92, 60, 1.4],
  [150, 170, 0.8],
  [205, 95, 1.1],
  [250, 240, 0.9],
  [300, 40, 1.3],
  [345, 190, 1],
  [390, 110, 0.8],
  [430, 300, 1.2],
  [560, 60, 1],
  [600, 250, 1.4],
  [70, 330, 1.1],
  [180, 300, 0.8],
  [330, 330, 1],
  [520, 340, 0.9],
  [615, 400, 1.1],
  [30, 440, 0.9],
  [610, 140, 0.8],
] as const

/** Fondo del panel de acceso: el púlsar que late y el borde de un planeta */
export function PulsarScene() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 640 900"
      preserveAspectRatio="xMaxYMin slice"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <radialGradient id="pulsar-glow">
          <stop offset="0" stopColor="var(--beacon)" stopOpacity="0.45" />
          <stop offset="1" stopColor="var(--beacon)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pulsar-planet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f08a55" />
          <stop offset="1" stopColor="#b8472a" />
        </linearGradient>
      </defs>
      <g fill="var(--moon)" opacity="0.7">
        {STARS.map(([cx, cy, r]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <circle cx="480" cy="190" r="105" fill="url(#pulsar-glow)" />
      <g fill="none" stroke="var(--beacon)">
        <circle cx="480" cy="190" r="34" opacity="0.7" />
        <circle cx="480" cy="190" r="62" opacity="0.35" />
        <circle cx="480" cy="190" r="96" opacity="0.18" />
        <circle className="pulsar-ring" cx="480" cy="190" r="34" />
      </g>
      <path d="M516 68 484 186 444 312 476 194Z" fill="#c9f6f4" opacity="0.6" />
      <circle cx="480" cy="190" r="11" fill="#fff" />
      <circle cx="600" cy="1010" r="270" fill="url(#pulsar-planet)" />
      <path d="M600 740a270 270 0 0 1 0 540 390 390 0 0 0 0-540Z" fill="#3b130b" opacity="0.35" />
    </svg>
  )
}
