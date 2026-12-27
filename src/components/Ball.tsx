/** `id` names its shading, so that two balls can share a page. */
export default function Ball({ id }: { id: string }) {
  return (
    <svg viewBox="-17 -17 34 34" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0.45" stopColor="#fff" />
          <stop offset="1" stopColor="#b9c3bd" />
        </radialGradient>
      </defs>
      <circle r="16" fill={`url(#${id})`} />
      <path
        fill="#17200f"
        d="m0-7 6.700 4.900-2.600 7.800h-8.200l-2.600-7.800ZM-4-15.500h8l-4 3.500ZM14.600-6.500l1.200 7-3.800-3.300ZM10.500 12l-6.500 3.600 1.500-4.800ZM-10.500 12l5-1.200 1.500 4.800ZM-14.600-6.500l2.600 3.700-3.800 3.300Z"
      />
    </svg>
  );
}
