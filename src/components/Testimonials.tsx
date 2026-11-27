import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { SAMPLE_TESTIMONIALS } from '../data/testimonials';

export function Testimonials() {
  return (
    <section id="testimonials" className="bg-[#EDE2D3] py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-3">
            NEIGHBORHOOD NOTES
          </p>
          <h2 className="font-serif text-[clamp(1.85rem,3.4vw,2.95rem)] font-semibold text-[#281810] leading-[1.15] mb-4">
            Sweet Words from Our Customers
          </h2>
          <p className="text-[15px] sm:text-base leading-[1.7] text-[#5A493D]">
            Good baking brings people together. Here’s what our customers have
            to say.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {SAMPLE_TESTIMONIALS.map((item, idx) => (
            <motion.blockquote
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.55,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="bg-[#FAF6EF] rounded-sm p-6 sm:p-7 shadow-[0_8px_28px_rgba(40,24,16,0.06)] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="flex items-center gap-1 text-[#B88652]"
                    aria-label={`${item.rating} out of 5 stars`}
                  >
                    {Array.from({ length: item.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 fill-[#B88652]"
                        strokeWidth={1.5}
                      />
                    ))}
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-serif text-4xl leading-none text-[#D8C7B3]"
                  >
                    &ldquo;
                  </span>
                </div>

                <p className="text-[14.5px] leading-[1.68] text-[#3B2419] mb-5">
                  {item.quote}
                </p>
              </div>

              <footer className="flex items-center gap-3.5 pt-5 border-t border-[#D8C7B3]/60">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-[#EDE2D3] text-[#875039] font-serif font-semibold text-sm flex items-center justify-center shrink-0"
                >
                  {item.initials}
                </div>
                <div>
                  <cite className="not-italic block font-serif text-base font-semibold text-[#281810]">
                    {item.name}
                  </cite>
                  <span className="block text-xs text-[#746357]">
                    {item.neighborhood}
                  </span>
                </div>
              </footer>
            </motion.blockquote>
          ))}
        </div>

        <p className="text-center text-xs text-[#746357] mt-8">
          Sample guest reflections shown for presentation preview and ready to
          be replaced with verified bakery reviews.
        </p>
      </div>
    </section>
  );
}
