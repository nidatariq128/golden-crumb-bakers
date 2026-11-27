import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Plus, Minus, Clock, Check } from 'lucide-react';
import type { BakeryProduct } from '../types/bakery';
import { BakedImage } from './BakedImage';

interface ProductQuickViewModalProps {
  product: BakeryProduct | null;
  onClose: () => void;
  onAddToCart: (product: BakeryProduct, quantity: number) => void;
  onDirectOrder?: (product: BakeryProduct, quantity: number) => void;
  onInquireCustomCake?: () => void;
}

export function ProductQuickViewModal({
  product,
  onClose,
  onAddToCart,
  onDirectOrder,
  onInquireCustomCake,
}: ProductQuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setAdded(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product, onClose]);

  const handleAdd = () => {
    if (!product) return;
    onAddToCart(product, quantity);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
    }, 1300);
  };

  return (
    <AnimatePresence>
      {product && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#281810]/60 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-view-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-[#FAF6EF] text-[#281810] rounded-sm shadow-2xl border border-[#D8C7B3] overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh] overflow-y-auto"
          >
            {/* Left Image */}
            <div className="md:col-span-6 aspect-[4/3] md:aspect-auto md:min-h-[380px] bg-[#EDE2D3]">
              <BakedImage
                src={product.image}
                alt={product.imageAlt}
                className="w-full h-full"
              />
            </div>

            {/* Right Details */}
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#875039]">
                    {product.category} · {product.unit}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close product details"
                    className="w-9 h-9 rounded-full border border-[#D8C7B3] flex items-center justify-center text-[#281810] hover:bg-[#EDE2D3] transition-colors shrink-0 -mt-1 -mr-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-baseline justify-between gap-4 mb-3">
                  <h2
                    id="quick-view-title"
                    className="font-serif text-2xl sm:text-[26px] font-semibold text-[#281810] leading-snug"
                  >
                    {product.name}
                  </h2>
                  <span className="font-serif text-2xl font-semibold text-[#281810] tabular-nums shrink-0">
                    ${product.price.toFixed(2)}
                  </span>
                </div>

                <p className="text-sm leading-[1.7] text-[#5A493D] mb-5">
                  {product.description}
                </p>

                <div className="border-t border-[#D8C7B3]/80 pt-4 space-y-3 text-sm">
                  <div>
                    <span className="block text-[10.5px] uppercase tracking-[0.16em] text-[#746357] mb-0.5">
                      Baker&rsquo;s Tasting Notes
                    </span>
                    <p className="text-[#3B2419] italic font-serif">
                      {product.tastingNotes}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#5A493D]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#875039]" />
                      <span>Oven: {product.ovenTime}</span>
                    </span>
                    <span>Contains: {product.allergens}</span>
                    {product.nutFree && (
                      <span className="font-medium text-[#875039]">
                        Nut-Free Recipe
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-[#D8C7B3]/80 space-y-3">
                {product.soldOut ? (
                  <div className="py-3 px-4 rounded-md bg-[#EDE2D3] text-center text-xs font-medium uppercase tracking-[0.14em] text-[#746357]">
                    Sold Out for Today — Next Batch at {product.ovenTime}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-full border border-[#D8C7B3] bg-[#F4EDE2]">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          aria-label="Decrease quantity"
                          className="w-10 h-10 flex items-center justify-center text-[#281810] hover:text-[#875039]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.min(24, q + 1))}
                          aria-label="Increase quantity"
                          className="w-10 h-10 flex items-center justify-center text-[#281810] hover:text-[#875039]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleAdd}
                        className={`flex-1 h-11 px-4 rounded-full text-xs font-medium uppercase tracking-[0.14em] whitespace-nowrap inline-flex items-center justify-center gap-1.5 border transition-colors ${
                          added
                            ? 'bg-[#3B2419] border-[#3B2419] text-[#FAF6EF]'
                            : 'bg-[#FAF6EF] border-[#875039] text-[#875039] hover:bg-[#EDE2D3]'
                        }`}
                      >
                        {added ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>ADDED TO BAG</span>
                          </>
                        ) : (
                          <span>
                            ADD TO BAG · ${(product.price * quantity).toFixed(2)}
                          </span>
                        )}
                      </button>
                    </div>

                    {onDirectOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onDirectOrder(product, quantity);
                        }}
                        className="w-full h-11 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                      >
                        ORDER NOW · ${(product.price * quantity).toFixed(2)}
                      </button>
                    )}
                  </div>
                )}

                {product.category === 'Custom Cakes' && onInquireCustomCake && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInquireCustomCake();
                    }}
                    className="w-full py-2.5 text-center text-xs font-medium uppercase tracking-[0.14em] text-[#875039] hover:text-[#281810] underline underline-offset-4"
                  >
                    Customize Size &amp; Inscription in Cake Builder
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
