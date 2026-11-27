import { motion } from 'motion/react';
import { BakedImage } from './BakedImage';
import type { PageRoute } from '../types/bakery';

interface FinalCTAProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

export function FinalCTA({ onNavigate }: FinalCTAProps) {
  return (
    <section className="relative bg-[#3B2419] text-[#FAF6EF] overflow-hidden">
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Supporting Bakery Photograph */}
        <div className="relative lg:col-span-6 min-h-[280px] sm:min-h-[360px] lg:min-h-[480px] overflow-hidden">
          <BakedImage
            src="/src/assets/images/cta_bakery_spread_1795693786732.jpg"
            alt="Sunlit artisan bakery table with golden sourdough loaves, butter croissants, and flour bowls"
            className="w-full h-full"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#281810]/65 via-[#281810]/20 to-transparent"
          />
        </div>

        {/* Conversion Copy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 px-6 sm:px-10 lg:px-16 py-14 sm:py-20 flex flex-col justify-center bg-[#3B2419]"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8C7B3] mb-3.5">
            WARM FROM OUR HEARTH
          </p>
          <h2 className="font-serif text-[clamp(2rem,3.6vw,3.15rem)] font-semibold text-[#FAF6EF] leading-[1.12] mb-5 max-w-[15ch]">
            Something Delicious Is Waiting.
          </h2>
          <p className="text-[15px] sm:text-base leading-[1.7] text-[#EDE2D3] mb-8 max-w-[44ch]">
            Make your day a little sweeter. Discover your favorites and enjoy
            freshly baked goodness made with care.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="px-8 py-3.5 rounded-full bg-[#FAF6EF] hover:bg-[#EDE2D3] text-[#281810] text-xs font-semibold uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EF]"
            >
              ORDER ONLINE
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-8 py-3.5 rounded-full border border-[#D8C7B3]/55 hover:border-[#FAF6EF] hover:bg-[#FAF6EF]/10 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EF]"
            >
              CONTACT US
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
