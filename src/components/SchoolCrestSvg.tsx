export function SchoolCrestSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Biểu trưng Trường THCS Hiệp Phước"
    >
      <path
        d="M24 3L41 9.5V22.5C41 33.4 33.8 41.9 24 45C14.2 41.9 7 33.4 7 22.5V9.5L24 3Z"
        fill="#ECFDF5"
        stroke="#059669"
        strokeWidth="2.4"
      />
      <path
        d="M14.5 18.5C17.5 17.3 21 17.8 24 19.8C27 17.8 30.5 17.3 33.5 18.5V32.5C30.5 31.3 27 31.8 24 33.8C21 31.8 17.5 31.3 14.5 32.5V18.5Z"
        fill="#FFFFFF"
        stroke="#0D9488"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M24 19.8V33.8" stroke="#0D9488" strokeWidth="1.6" />
      <path
        d="M24 11C20.5 11.4 18.2 14 18.5 17.2C21.6 17.5 24 15.2 24 11Z"
        fill="#10B981"
      />
      <path
        d="M24 11C27.5 11.4 29.8 14 29.5 17.2C26.4 17.5 24 15.2 24 11Z"
        fill="#0D9488"
      />
      <circle cx="24" cy="10.2" r="1.6" fill="#047857" />
    </svg>
  );
}
