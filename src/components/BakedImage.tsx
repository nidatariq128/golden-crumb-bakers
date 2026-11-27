import { useState } from 'react';
import { Croissant } from 'lucide-react';

interface BakedImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  objectPosition?: string;
}

export function BakedImage({
  src,
  alt,
  className = '',
  priority = false,
  objectPosition = 'center center',
}: BakedImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDE2D3] via-[#F4EDE2] to-[#D8C7B3] text-[#875039] p-6 text-center ${className}`}
      >
        <Croissant className="w-8 h-8 mb-2 opacity-70" strokeWidth={1.5} />
        <span className="font-serif text-sm text-[#3B2419] max-w-[20ch] leading-snug">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      onError={() => setFailed(true)}
      style={{ objectPosition }}
      className={`object-cover ${className}`}
    />
  );
}
