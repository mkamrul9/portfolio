const KITS = {
  home: { cloth: "var(--home)", trim: "#ffcf3f" },
  away: { cloth: "var(--away)", trim: "#1d2029" },
};

/** The same two kits the teams wear in the match. */
export default function Shirt({
  number,
  team = "home",
}: {
  number?: number;
  team?: keyof typeof KITS;
}) {
  const { cloth, trim } = KITS[team];
  return (
    <svg className="shirt" viewBox="0 0 44 40" aria-hidden="true">
      <path
        fill={cloth}
        d="M15 2 4 7.500 1.500 18l7.500 2v18h26V20l7.500-2L40 7.500 29 2c-2.500 4-11.500 4-14 0Z"
      />
      <path
        fill="none"
        stroke={trim}
        strokeWidth="2"
        d="M15 2c2.500 4 11.500 4 14 0M1.800 16.700l7.200 2M42.200 16.700l-7.200 2"
      />
      {number !== undefined && (
        <text x="22" y="28">
          {number}
        </text>
      )}
    </svg>
  );
}
