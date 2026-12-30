type Props = {
  size?: "sm" | "md" | "lg";
  tone?: "solid" | "plain";
};

const BOX = {
  sm: "size-10",
  md: "size-12",
  lg: "size-20",
} as const;

const ICON = {
  sm: "size-5",
  md: "size-6",
  lg: "size-10",
} as const;

export function BrandMark({ size = "md", tone = "solid" }: Props) {
  return (
    <span
      className={
        "grid shrink-0 place-items-center rounded-2xl " +
        BOX[size] +
        (tone === "solid" ? " bg-emerald text-surface" : " bg-mint text-emerald")
      }
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className={ICON[size]} fill="none">
        <path d="M8 18.5c0 4.2 3.6 7.5 8 7.5s8-3.3 8-7.5H8Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M16 7.5c2.8 2.4 4.2 5 4.2 7.2 0 1.8-1.8 3.3-4.2 3.3s-4.2-1.5-4.2-3.3c0-2.2 1.4-4.8 4.2-7.2Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M16 11.2v4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M11.5 26.5h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}
