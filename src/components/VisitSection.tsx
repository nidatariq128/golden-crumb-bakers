import { motion } from 'motion/react';
import { MapPin, Clock, Phone } from 'lucide-react';
import { BUSINESS_CONFIG, DEFAULT_SITE_SETTINGS } from '../data/business';
import type { BakerySiteSettings, PageRoute } from '../types/bakery';
import { BakedImage } from './BakedImage';

interface VisitSectionProps {
  settings?: BakerySiteSettings;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

export function VisitSection({
  settings = DEFAULT_SITE_SETTINGS,
  onNavigate,
}: VisitSectionProps) {
  return (
    <section id="visit" className="bg-[#FAF6EF] py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column — Text Content */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-3.5">
              COME EXPERIENCE THE DIFFERENCE
            </p>

            <h2 className="font-serif text-[clamp(1.85rem,3.4vw,2.95rem)] font-semibold text-[#281810] leading-[1.14] mb-5">
              Visit Us Today
            </h2>

            <p className="text-[15px] sm:text-base leading-[1.7] text-[#5A493D] mb-4 max-w-[46ch]">
              Step into our little corner of freshness, where the aroma of warm
              bread and freshly baked pastries welcomes you. Whether you’re
              stopping by for your morning coffee or picking up something
              special, we’d love to see you.
            </p>

            <p className="text-sm italic font-serif text-[#875039] mb-7">
              Freshly baked every morning. Thoughtfully prepared throughout the
              day.
            </p>

            {/* Location / Hours / Phone */}
            <div className="border-t border-[#D8C7B3]/80 divide-y divide-[#D8C7B3]/70 mb-8">
              <div className="py-3.5 flex items-start gap-3.5">
                <MapPin
                  className="w-4 h-4 text-[#875039] mt-1 shrink-0"
                  strokeWidth={1.7}
                />
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-[#746357] mb-0.5">
                    Location
                  </span>
                  <span className="text-[15px] text-[#281810] font-medium">
                    {settings.addressLine1}, {settings.addressLine2}
                  </span>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <Clock
                  className="w-4 h-4 text-[#875039] mt-1 shrink-0"
                  strokeWidth={1.7}
                />
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-[#746357] mb-0.5">
                    Opening Hours
                  </span>
                  <span className="text-[15px] text-[#281810] font-medium">
                    {settings.hoursShort}
                  </span>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <Phone
                  className="w-4 h-4 text-[#875039] mt-1 shrink-0"
                  strokeWidth={1.7}
                />
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-[#746357] mb-0.5">
                    Bakery Desk
                  </span>
                  <a
                    href={`tel:${settings.phoneDisplay.replace(/[^+\d]/g, '')}`}
                    className="text-[15px] text-[#281810] font-medium hover:text-[#875039] transition-colors tabular-nums"
                  >
                    {settings.phoneDisplay}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-7 py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
              >
                VISIT OUR BAKERY
              </button>
              <a
                href={BUSINESS_CONFIG.mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-full border border-[#875039]/45 hover:bg-[#EDE2D3] text-[#281810] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
              >
                GET DIRECTIONS
              </a>
            </div>
          </motion.div>

          {/* Right Column — Clean Asymmetrical Two-Image Composition */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="grid grid-cols-12 gap-4 sm:gap-5 items-stretch">
              <div className="col-span-7 h-[230px] sm:h-[330px] lg:h-[390px] overflow-hidden rounded-sm shadow-[0_14px_34px_rgba(40,24,16,0.09)] bg-[#EDE2D3]">
                <BakedImage
                  src="/src/assets/images/visit_artisan_cookies_1795693782561.jpg"
                  alt="Freshly baked brown-butter chocolate chunk cookies and sea-salt sablés on travertine stone"
                  className="w-full h-full transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>

              <div className="col-span-5 h-[230px] sm:h-[330px] lg:h-[390px] overflow-hidden rounded-sm shadow-[0_14px_34px_rgba(40,24,16,0.1)] bg-[#EDE2D3]">
                <BakedImage
                  src="/src/assets/images/visit_powdered_cake_1795693782951.jpg"
                  alt="Overhead view of an almond and olive oil cake dusted with powdered sugar on ceramic plate"
                  className="w-full h-full transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
