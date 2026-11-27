import { motion } from 'motion/react';
import { BAKERY_PRODUCTS } from '../data/products';
import type { BakeryProduct, PageRoute } from '../types/bakery';
import { BakedImage } from './BakedImage';

interface BakeryGalleryProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
  onQuickView: (product: BakeryProduct) => void;
}

const getProduct = (id: string): BakeryProduct =>
  BAKERY_PRODUCTS.find((p) => p.id === id) ?? BAKERY_PRODUCTS[0];

export function BakeryGallery({ onNavigate, onQuickView }: BakeryGalleryProps) {
  const milleFeuille = getProduct('vanilla-mille-feuille');
  const cinnamonSwirl = getProduct('cardamom-cinnamon-knot');
  const berryCake = getProduct('tiered-berry-chantilly');
  const croissantsBox = getProduct('honeycomb-croissant-six');
  const cookiesSet = getProduct('dark-rye-cookie-biscotti-plate');
  const pearTart = getProduct('poached-pear-frangipane-tart');

  return (
    <section id="gallery" className="bg-[#F4EDE2] py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Top Showcase Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch mb-5 lg:mb-6">
          {/* Image 1: Layered Cream Pastry */}
          <motion.figure
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="sm:col-span-1 lg:col-span-4 flex flex-col"
          >
            <button
              type="button"
              onClick={() => onQuickView(milleFeuille)}
              aria-label={`Inspect ${milleFeuille.name}`}
              className="group relative h-[240px] sm:h-[280px] lg:h-[310px] w-full overflow-hidden rounded-sm shadow-[0_12px_30px_rgba(40,24,16,0.08)] bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
            >
              <BakedImage
                src={milleFeuille.image}
                alt={milleFeuille.imageAlt}
                className="w-full h-full transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <span className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#281810]/75 via-[#281810]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between text-[#FAF6EF] text-xs">
                <span className="font-serif text-base">{milleFeuille.name}</span>
                <span className="tabular-nums font-medium">
                  ${milleFeuille.price.toFixed(2)}
                </span>
              </span>
            </button>
          </motion.figure>

          {/* Image 2: Freshly Baked Cinnamon Swirls */}
          <motion.figure
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="sm:col-span-1 lg:col-span-3 flex flex-col"
          >
            <button
              type="button"
              onClick={() => onQuickView(cinnamonSwirl)}
              aria-label={`Inspect ${cinnamonSwirl.name}`}
              className="group relative h-[240px] sm:h-[280px] lg:h-[310px] w-full overflow-hidden rounded-sm shadow-[0_12px_30px_rgba(40,24,16,0.08)] bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
            >
              <BakedImage
                src={cinnamonSwirl.image}
                alt={cinnamonSwirl.imageAlt}
                className="w-full h-full transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <span className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#281810]/75 via-[#281810]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between text-[#FAF6EF] text-xs">
                <span className="font-serif text-base">{cinnamonSwirl.name}</span>
                <span className="tabular-nums font-medium">
                  ${cinnamonSwirl.price.toFixed(2)}
                </span>
              </span>
            </button>
          </motion.figure>

          {/* Image 3: Premium Celebration Berry Cake */}
          <motion.figure
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="sm:col-span-1 lg:col-span-5 flex flex-col"
          >
            <button
              type="button"
              onClick={() => onQuickView(berryCake)}
              aria-label={`Inspect ${berryCake.name}`}
              className="group relative h-[240px] sm:h-[280px] lg:h-[310px] w-full overflow-hidden rounded-sm shadow-[0_12px_30px_rgba(40,24,16,0.09)] bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
            >
              <BakedImage
                src={berryCake.image}
                alt={berryCake.imageAlt}
                className="w-full h-full transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <span className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#281810]/75 via-[#281810]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between text-[#FAF6EF] text-xs">
                <span className="font-serif text-base">{berryCake.name}</span>
                <span className="tabular-nums font-medium">
                  ${berryCake.price.toFixed(2)}
                </span>
              </span>
            </button>
          </motion.figure>
        </div>

        {/* Lower Row: Supporting Food Frames + Integrated Editorial Story Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Left Column: Golden Croissants + Cookies/Tart Pair */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-5">
            <motion.figure
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="col-span-2"
            >
              <button
                type="button"
                onClick={() => onQuickView(croissantsBox)}
                aria-label={`Inspect ${croissantsBox.name}`}
                className="group relative w-full aspect-[16/9] overflow-hidden rounded-sm shadow-[0_10px_28px_rgba(40,24,16,0.08)] bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
              >
                <BakedImage
                  src={croissantsBox.image}
                  alt={croissantsBox.imageAlt}
                  className="w-full h-full transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#281810]/75 via-[#281810]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between text-[#FAF6EF] text-xs">
                  <span className="font-serif text-base">
                    {croissantsBox.name}
                  </span>
                  <span className="tabular-nums font-medium">
                    ${croissantsBox.price.toFixed(2)}
                  </span>
                </span>
              </button>
            </motion.figure>

            <motion.figure
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                type="button"
                onClick={() => onQuickView(cookiesSet)}
                aria-label={`Inspect ${cookiesSet.name}`}
                className="group relative w-full aspect-[4/3] overflow-hidden rounded-sm shadow-[0_10px_28px_rgba(40,24,16,0.08)] bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
              >
                <BakedImage
                  src={cookiesSet.image}
                  alt={cookiesSet.imageAlt}
                  className="w-full h-full transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#281810]/75 via-[#281810]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between text-[#FAF6EF] text-xs">
                  <span className="font-serif text-sm truncate pr-2">
                    {cookiesSet.name}
                  </span>
                  <span className="tabular-nums font-medium shrink-0">
                    ${cookiesSet.price.toFixed(2)}
                  </span>
                </span>
              </button>
            </motion.figure>

            <motion.figure
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                type="button"
                onClick={() => onQuickView(pearTart)}
                aria-label={`Inspect ${pearTart.name}`}
                className="group relative w-full aspect-[4/3] overflow-hidden rounded-sm shadow-[0_10px_28px_rgba(40,24,16,0.08)] bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
              >
                <BakedImage
                  src={pearTart.image}
                  alt={pearTart.imageAlt}
                  className="w-full h-full transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#281810]/75 via-[#281810]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between text-[#FAF6EF] text-xs">
                  <span className="font-serif text-sm truncate pr-2">
                    {pearTart.name}
                  </span>
                  <span className="tabular-nums font-medium shrink-0">
                    ${pearTart.price.toFixed(2)}
                  </span>
                </span>
              </button>
            </motion.figure>
          </div>

          {/* Right Column: Editorial Craft Story Panel */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-[#FAF6EF] border border-[#D8C7B3]/70 rounded-sm p-6 sm:p-8 lg:p-10 flex flex-col justify-between shadow-[0_10px_30px_rgba(40,24,16,0.05)]"
          >
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-2.5">
                SIGNATURE COLLECTION · CLICK ANY PHOTO TO EXPLORE
              </p>
              <h2 className="font-serif text-[clamp(1.8rem,3.1vw,2.65rem)] font-semibold text-[#281810] leading-[1.15] mb-3.5">
                The Art of Beautiful Baking
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#5A493D] mb-6 max-w-[48ch]">
                Every detail matters. From the first fold of pastry to the final
                finishing touch, we create little moments worth savoring.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#D8C7B3] pt-6 mb-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#281810] mb-2">
                    Crafted with Care
                  </h3>
                  <p className="text-sm leading-[1.68] text-[#5A493D]">
                    Traditional techniques, thoughtful preparation, and a
                    passion for exceptional baking.
                  </p>
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#281810] mb-2">
                    Made to Be Remembered
                  </h3>
                  <p className="text-sm leading-[1.68] text-[#5A493D]">
                    Beautiful flavors and timeless creations for everyday
                    moments and special celebrations.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="px-7 py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
              >
                EXPLORE OUR COLLECTION
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
