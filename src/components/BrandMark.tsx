interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-5 h-5' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 21V4" />
      <path d="M12 7c-2.5 0-4-1.5-4-3.5 2 0 4 1.5 4 3.5Z" />
      <path d="M12 7c2.5 0 4-1.5 4-3.5-2 0-4 1.5-4 3.5Z" />
      <path d="M12 12c-2.8 0-4.5-1.6-4.5-3.8 2.2 0 4.5 1.6 4.5 3.8Z" />
      <path d="M12 12c2.8 0 4.5-1.6 4.5-3.8-2.2 0-4.5 1.6-4.5 3.8Z" />
      <path d="M12 17c-2.8 0-4.5-1.6-4.5-3.8 2.2 0 4.5 1.6 4.5 3.8Z" />
      <path d="M12 17c2.8 0 4.5-1.6 4.5-3.8-2.2 0-4.5 1.6-4.5 3.8Z" />
    </svg>
  );
}
