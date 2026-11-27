import { Instagram, Facebook, MapPin, Clock } from 'lucide-react';
import { BUSINESS_CONFIG, DEFAULT_SITE_SETTINGS } from '../data/business';
import type { BakerySiteSettings } from '../types/bakery';

interface AnnouncementBarProps {
  settings?: BakerySiteSettings;
}

export function AnnouncementBar({
  settings = DEFAULT_SITE_SETTINGS,
}: AnnouncementBarProps) {
  return (
    <div className="hidden md:block bg-[#EDE2D3]/85 border-b border-[#D8C7B3]/80 text-[#3B2419]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-8 flex items-center justify-between gap-6 text-[10.5px] tracking-[0.12em] uppercase">
        <p className="font-medium text-[#5A493D] whitespace-nowrap truncate">
          {settings.announcement}
        </p>

        <div className="flex items-center gap-4 shrink-0 text-[#5A493D]">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Clock
              className="w-3 h-3 text-[#875039] shrink-0"
              strokeWidth={1.6}
            />
            <span className="tabular-nums">{settings.hoursShort}</span>
          </span>

          <span
            className="hidden lg:block h-3 w-px bg-[#C9B59C] shrink-0"
            aria-hidden="true"
          />

          <a
            href={BUSINESS_CONFIG.mapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center gap-1.5 hover:text-[#281810] transition-colors whitespace-nowrap"
          >
            <MapPin
              className="w-3 h-3 text-[#875039] shrink-0"
              strokeWidth={1.6}
            />
            <span>{settings.addressLine1}</span>
          </a>

          <span
            className="h-3 w-px bg-[#C9B59C] shrink-0"
            aria-hidden="true"
          />

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={BUSINESS_CONFIG.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow The Golden Crumb on Instagram"
              className="text-[#5A493D] hover:text-[#875039] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" strokeWidth={1.6} />
            </a>
            <a
              href={BUSINESS_CONFIG.social.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow The Golden Crumb on Facebook"
              className="text-[#5A493D] hover:text-[#875039] transition-colors"
            >
              <Facebook className="w-3.5 h-3.5" strokeWidth={1.6} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
