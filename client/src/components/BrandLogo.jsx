const BrandLogo = ({ light = false, size = 28 }) => {
  const stroke = light ? "#F6F7F4" : "#15211C";
  const accent = light ? "#D8B384" : "#1C4A3A";

  return (
    <span className="nav-brand">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M4 15.5L16 5L28 15.5"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M8 13.5V26.5H24V13.5"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="miter"
        />
        <path
          d="M13 26.5V19C13 17.3431 14.3431 16 16 16C17.6569 16 19 17.3431 19 19V26.5"
          stroke={accent}
          strokeWidth="2"
        />
      </svg>
      <span
        className="nav-brand-text"
        style={{ color: light ? "#F6F7F4" : "#15211C" }}
      >
        Dream Nest
      </span>
    </span>
  );
};

export default BrandLogo;
