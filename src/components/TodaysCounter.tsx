import { useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Plus, Check, ArrowRight } from 'lucide-react';
import { BAKERY_PRODUCTS, DAILY_OVEN_SCHEDULE } from '../data/products';
import type { BakeryProduct, PageRoute } from '../types/bakery';
import { BakedImage } from './BakedImage';

interface TodaysCounterProps {
  products?: BakeryProduct[];
  onAddToCart: (product: BakeryProduct, quantity: number) => void;
  onDirectOrder?: (product: BakeryProduct, quantity: number) => void;
  onQuickView: (product: BakeryProduct) => void;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

const COUNTER_PRODUCT_IDS = [
  'cultured-butter-croissant',
  'country-sourdough-boule',
  'cardamom-cinnamon-knot',
  'vanilla-mille-feuille',
];

export function TodaysCounter({
  products = BAKERY_PRODUCTS,
  onAddToCart,
  onDirectOrder,
  onQuickView,
  onNavigate,
}: TodaysCounterProps) {
  const [addedId, setAddedId] = useState<string | null>(null);

  const featuredItems = COUNTER_PRODUCT_IDS.map((id) =>
    products.find((p) => p.id === id)
  ).filter((p): p is BakeryProduct => Boolean(p));

  const handleQuickAdd = (product: BakeryProduct) => {
    onAddToCart(product, 1);
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <section className="bg-[#F4EDE2] py-12 sm:py-16 lg:py-20 border-b border-[#D8C7B3]/60">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Daily Oven Schedule Strip */}
        <div className="bg-[#FAF6EF] border border-[#D8C7B3]/80 rounded-sm p-5 sm:p-7 mb-10 shadow-[0_6px_22px_rgba(40,24,16,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-[#D8C7B3]/70">
            <div className="flex items-center gap-2 text-[#875039]">
              <Clock className="w-4 h-4" strokeWidth={1.7} />
              <span className="text-[11px] font-medium uppercase tracking-[0.2em]">
                DAILY OVEN SCHEDULE · FRESH OUT OF THE HEARTH
              </span>
            </div>
            <span className="text-xs text-[#746357]">
              Tuesday through Sunday bake cadence
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {DAILY_OVEN_SCHEDULE.map((slot) => (
              <div key={slot.time} className="space-y-1">
                <span className="block font-serif text-xl font-semibold text-[#875039] tabular-nums">
                  {slot.time}
                </span>
                <h3 className="font-serif text-base font-semibold text-[#281810]">
                  {slot.title}
                </h3>
                <p className="text-xs leading-[1.6] text-[#5A493D]">
                  {slot.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Item Quick Counter Preview */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-2">
              SIGNATURE BEST-SELLERS
            </p>
            <h2 className="font-serif text-[clamp(1.75rem,3vw,2.5rem)] font-semibold text-[#281810] leading-[1.15]">
              Fresh at the Counter Today
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#875039] hover:text-[#281810] transition-colors self-start sm:self-auto"
          >
            <span>VIEW FULL MENU ({products.length} ITEMS)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredItems.map((product, index) => {
            const isAdded = addedId === product.id;
            return (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group bg-[#FAF6EF] rounded-sm overflow-hidden shadow-[0_6px_22px_rgba(40,24,16,0.06)] flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onQuickView(product)}
                    className="relative block w-full aspect-[4/3] overflow-hidden bg-[#EDE2D3] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
                    aria-label={`View tasting details for ${product.name}`}
                  >
                    <BakedImage
                      src={product.image}
                      alt={product.imageAlt}
                      className={`w-full h-full transition-transform duration-500 group-hover:scale-[1.04] ${
                        product.soldOut ? 'opacity-65 grayscale-[30%]' : ''
                      }`}
                    />
                    {product.soldOut && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-[#281810]/85 text-[#FAF6EF] text-[10px] font-medium uppercase tracking-[0.14em]">
                        Sold Out Today
                      </span>
                    )}
                  </button>

                  <div className="p-4 sm:p-5">
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-[#746357] mb-1.5 truncate">
                      {product.ovenTime} · {product.unit}
                    </p>
                    <div className="flex items-start justify-between gap-2 min-h-[3.1rem]">
                      <h3 className="font-serif text-[17px] font-semibold text-[#281810] leading-snug line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onQuickView(product)}
                          className="text-left hover:text-[#875039] transition-colors"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <span className="text-sm font-semibold text-[#281810] tabular-nums shrink-0 pt-0.5">
                        ${product.price.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                  {product.soldOut ? (
                    <div className="w-full h-10 rounded-full bg-[#EDE2D3]/70 text-[#746357] text-[11px] font-medium uppercase tracking-[0.15em] inline-flex items-center justify-center">
                      SOLD OUT TODAY
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className={`flex-1 h-10 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1 transition-colors duration-200 ${
                          isAdded
                            ? 'bg-[#3B2419] text-[#FAF6EF]'
                            : 'bg-[#EDE2D3] hover:bg-[#D8C7B3] text-[#281810]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>ADDED</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>BAG</span>
                          </>
                        )}
                      </button>

                      {onDirectOrder && (
                        <button
                          type="button"
                          onClick={() => onDirectOrder(product, 1)}
                          className="flex-1 h-10 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-[11px] font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                        >
                          ORDER NOW
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
