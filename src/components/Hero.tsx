import { motion } from 'motion/react';
import { BakedImage } from './BakedImage';
import type { PageRoute } from '../types/bakery';

interface HeroProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

export function Hero({ onNavigate }: HeroProps) {
  return (
    <section
      id="home"
      className="relative bg-[#F4EDE2] overflow-hidden border-b border-[#D8C7B3]/60"
    >
      {/* Desktop Full-Width Overhead Flat-Lay Composition (1024px+) */}
      <div className="hidden lg:block bg-[#EDE2D3]">
        <div className="relative w-full max-w-[1520px] mx-auto aspect-[16/9] max-h-[760px] overflow-hidden">
          <motion.div
            initial={{ scale: 1.03, opacity: 0.92 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <BakedImage
              src="/src/assets/images/hero_flatlay_collage_1795694760651.jpg"
              alt="Overhead flat-lay of golden croissants, cappuccino, cinnamon swirl, and brioche ring framing the central hero message"
              priority
              objectPosition="center center"
              className="w-full h-full"
            />
          </motion.div>

          {/* Centered Typography Inside the Flat-Lay Cream Paper Space */}
          <div className="relative z-10 h-full flex items-center justify-center px-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[460px] xl:max-w-[540px] text-center px-6 py-7"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-3">
                BAKED FRESH. SERVED WITH LOVE.
              </p>

              <h1 className="font-serif text-[clamp(2.5rem,4.1vw,4.15rem)] leading-[1.06] tracking-[-0.02em] font-semibold text-[#281810] mb-4">
                Freshly Baked,
                <br />
                Just for You!
              </h1>

              <p className="text-[15px] xl:text-[16px] leading-[1.68] text-[#5A493D] max-w-[38ch] mx-auto mb-7">
                From golden, buttery croissants to handcrafted artisan breads,
                discover the simple joy of freshly baked goodness, made with
                care every single day.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5 mb-6">
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="px-7 py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
                >
                  EXPLORE OUR MENU
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'our-story')}
                  className="px-7 py-3.5 rounded-full border border-[#875039]/45 bg-[#FAF6EF]/90 hover:bg-[#EDE2D3] text-[#281810] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
                >
                  OUR STORY
                </button>
              </div>

              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#746357]">
                ARTISAN QUALITY{' '}
                <span className="mx-1.5 text-[#B88652]" aria-hidden="true">
                  •
                </span>{' '}
                FRESH DAILY{' '}
                <span className="mx-1.5 text-[#B88652]" aria-hidden="true">
                  •
                </span>{' '}
                MADE WITH PASSION
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Clean Editorial Layout (< 1024px) */}
      <div className="lg:hidden bg-[#FAF6EF] px-4 sm:px-8 pt-9 pb-10 sm:pt-12 sm:pb-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-xl mx-auto text-center"
        >
          <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-[#875039] mb-3">
            BAKED FRESH. SERVED WITH LOVE.
          </p>

          <h1 className="font-serif text-[clamp(2.25rem,8vw,3.25rem)] leading-[1.08] tracking-[-0.02em] font-semibold text-[#281810] mb-4">
            Freshly Baked,
            <br />
            Just for You!
          </h1>

          <p className="text-[14px] sm:text-[15.5px] leading-[1.68] text-[#5A493D] max-w-[36ch] mx-auto mb-6">
            From golden, buttery croissants to handcrafted artisan breads,
            discover the simple joy of freshly baked goodness, made with care
            every single day.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mb-5 max-w-sm sm:max-w-none mx-auto">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="px-7 py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors"
            >
              EXPLORE OUR MENU
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home', 'our-story')}
              className="px-7 py-3.5 rounded-full border border-[#875039]/45 bg-[#F4EDE2] hover:bg-[#EDE2D3] text-[#281810] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors"
            >
              OUR STORY
            </button>
          </div>

          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#746357]">
            ARTISAN QUALITY · FRESH DAILY · MADE WITH PASSION
          </p>
        </motion.div>

        {/* Clean Appetizing 3-Photo Food Showcase */}
        <div className="mt-8 max-w-2xl mx-auto grid grid-cols-2 gap-3 sm:gap-4">
          <div className="col-span-2 aspect-[16/10] overflow-hidden rounded-sm shadow-[0_10px_28px_rgba(40,24,16,0.09)] bg-[#EDE2D3]">
            <BakedImage
              src="/src/assets/images/hero_croissant_plate_1795693779083.jpg"
              alt="Golden flaky French butter croissant resting on a ceramic plate"
              priority
              className="w-full h-full"
            />
          </div>
          <div className="aspect-[4/3] overflow-hidden rounded-sm shadow-[0_8px_22px_rgba(40,24,16,0.08)] bg-[#EDE2D3]">
            <BakedImage
              src="/src/assets/images/hero_cinnamon_cappuccino_1795693778992.jpg"
              alt="Caramelized cinnamon brioche swirl pastry and cappuccino"
              priority
              className="w-full h-full"
            />
          </div>
          <div className="aspect-[4/3] overflow-hidden rounded-sm shadow-[0_8px_22px_rgba(40,24,16,0.08)] bg-[#EDE2D3]">
            <BakedImage
              src="/src/assets/images/hero_butter_croissant_1795693780676.jpg"
              alt="Flaky butter croissant halves showing delicate honeycomb crumb"
              priority
              className="w-full h-full"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
