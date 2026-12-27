const paths = {
  right: "M5 12h14m-6-6 6 6-6 6",
  left: "M19 12H5m6-6-6 6 6 6",
  down: "M12 5v14m-6-6 6 6 6-6",
  "up-right": "M6 18 18 6M8 6h10v10",
};

export function ArrowIcon({ direction = "up-right" }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      height="1em"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      style={{ display: "inline-block", flexShrink: 0, verticalAlign: "-0.125em" }}
      viewBox="0 0 24 24"
      width="1em"
    >
      <path d={paths[direction]} />
    </svg>
  );
}
