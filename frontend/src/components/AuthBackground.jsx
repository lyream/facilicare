export default function AuthBackground({ children }) {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-deep p-4 pb-24">
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {/* top */}
        <circle cx="70" cy="50" r="260" fill="#7a1c17" opacity="0.88" />
        <circle cx="440" cy="-20" r="190" fill="#86201c" opacity="0.8" />
        <circle cx="830" cy="90" r="245" fill="#7a1c17" opacity="0.88" />
        <circle cx="1160" cy="30" r="210" fill="#86201c" opacity="0.88" />
        {/* middle */}
        <circle cx="-20" cy="350" r="210" fill="#86201c" opacity="0.8" />
        <circle cx="250" cy="300" r="105" fill="#8f2620" opacity="0.7" />
        <circle cx="990" cy="335" r="125" fill="#8f2620" opacity="0.7" />
        <circle cx="1215" cy="390" r="230" fill="#7a1c17" opacity="0.88" />
        {/* bottom */}
        <circle cx="105" cy="690" r="245" fill="#7a1c17" opacity="0.88" />
        <circle cx="440" cy="720" r="210" fill="#86201c" opacity="0.8" />
        <circle cx="760" cy="670" r="175" fill="#8f2620" opacity="0.65" />
        <circle cx="1075" cy="705" r="265" fill="#86201c" opacity="0.88" />
        {/* small dots */}
        <circle cx="580" cy="105" r="46" fill="#a12b26" opacity="0.55" />
        <circle cx="195" cy="530" r="35" fill="#a12b26" opacity="0.55" />
        <circle cx="1040" cy="565" r="42" fill="#a12b26" opacity="0.55" />
      </svg>

      <div className="relative z-10 w-full max-w-sm">{children}</div>
    </div>
  )
}