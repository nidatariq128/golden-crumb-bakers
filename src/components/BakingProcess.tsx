import { motion } from 'motion/react';
import { Wheat, Sparkles, Flame, Gift } from 'lucide-react';
import type { ContactTopic } from '../types/bakery';

interface BakingProcessProps {
  onInquireTopic: (topic: ContactTopic) => void;
}

const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Carefully Selected Ingredients',
    description:
      'We choose quality ingredients—stoneground organic flours, cultured butter, and seasonal fruit—that bring natural flavor and exceptional results.',
    icon: Wheat,
  },
  {
    number: '02',
    title: 'Handcrafted with Passion',
    description:
      'Every loaf and pastry is shaped, folded, and rested by hand, receiving the unhurried attention and care it deserves.',
    icon: Sparkles,
  },
  {
    number: '03',
    title: 'Fresh from the Oven',
    description:
      'Baked on stone hearths before dawn and replenished throughout the morning for moments worth enjoying.',
    icon: Flame,
  },
];

export function BakingProcess({ onInquireTopic }: BakingProcessProps) {
  return (
    <section
      id="our-craft"
      className="bg-[#FAF6EF] py-12 sm:py-16 lg:py-20 border-y border-[#D8C7B3]/50"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-3">
            OUR BAKING PHILOSOPHY
          </p>
          <h2 className="font-serif text-[clamp(1.85rem,3.4vw,2.95rem)] font-semibold text-[#281810] leading-[1.15] mb-4">
            Good Things Take Time
          </h2>
          <p className="text-[15px] sm:text-base leading-[1.7] text-[#5A493D]">
            Great baking is never rushed. It begins with quality ingredients and
            ends with something worth sharing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {PROCESS_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.55,
                  delay: index * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative pt-6 border-t border-[#D8C7B3]"
              >
                <div className="flex items-center justify-between mb-5">
                  <span className="font-serif text-3xl text-[#B88652] tabular-nums font-medium">
                    {step.number}
                  </span>
                  <span className="w-10 h-10 rounded-full bg-[#EDE2D3] text-[#875039] flex items-center justify-center">
                    <Icon className="w-4 h-4" strokeWidth={1.6} />
                  </span>
                </div>

                <h3 className="font-serif text-xl sm:text-[23px] font-semibold text-[#281810] mb-2.5 leading-snug">
                  {step.title}
                </h3>

                <p className="text-[15px] leading-[1.68] text-[#5A493D]">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Corporate & Event Pastry Box Callout */}
        <div className="mt-10 pt-8 border-t border-[#D8C7B3]/80 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <span className="w-11 h-11 rounded-full bg-[#EDE2D3] text-[#875039] flex items-center justify-center shrink-0 mt-0.5">
              <Gift className="w-5 h-5" strokeWidth={1.6} />
            </span>
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#281810] mb-1">
                Morning Pastry Boxes &amp; Private Gatherings
              </h3>
              <p className="text-sm sm:text-[15px] leading-[1.65] text-[#5A493D]">
                Hosting an office breakfast, studio brunch, or family celebration?
                Reserve curated boxes of 12, 24, or 48 warm croissants, brioche
                swirls, and seasonal tarts.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onInquireTopic('Morning Catering & Pastry Trays')}
              className="px-6 py-3 rounded-full bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.15em] whitespace-nowrap transition-colors"
            >
              INQUIRE ABOUT EVENT BOXES
            </button>
            <button
              type="button"
              onClick={() => onInquireTopic('Custom Celebration Cake')}
              className="px-6 py-3 rounded-full border border-[#875039]/45 hover:bg-[#EDE2D3] text-[#281810] text-xs font-medium uppercase tracking-[0.15em] whitespace-nowrap transition-colors"
            >
              DESIGN A CUSTOM CAKE
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
