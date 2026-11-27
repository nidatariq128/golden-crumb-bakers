import { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Minus, ShoppingBag, Check, Search } from 'lucide-react';
import { BAKERY_PRODUCTS, PRODUCT_CATEGORIES } from '../data/products';
import type {
  BakeryProduct,
  CartItem,
  ContactTopic,
  DietaryFilter,
  ProductCategory,
} from '../types/bakery';
import { BakedImage } from '../components/BakedImage';

interface MenuProps {
  products?: BakeryProduct[];
  selectedCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  cartItems: CartItem[];
  onAddToCart: (product: BakeryProduct, quantity: number) => void;
  onDirectOrder?: (product: BakeryProduct, quantity: number) => void;
  onOpenCart: () => void;
  onQuickView: (product: BakeryProduct) => void;
  onInquireTopic: (topic: ContactTopic) => void;
}

const DIETARY_FILTERS: DietaryFilter[] = ['All', 'Signature', 'Nut-Free'];

function ExpandableDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const textRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const checkOverflow = () => {
      const el = textRef.current;
      if (!el || expanded) return;
      setCanExpand(el.scrollHeight > el.clientHeight + 2);
    };
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [text, expanded]);

  return (
    <div className="mb-3">
      <p
        ref={textRef}
        className={`text-[13.5px] leading-[1.58] text-[#5A493D] ${
          expanded ? '' : 'line-clamp-4'
        }`}
      >
        {text}
      </p>
      {(canExpand || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 text-xs font-medium text-[#875039] hover:text-[#3B2419] underline underline-offset-2 transition-colors"
        >
          {expanded ? 'See less' : 'See more'}
        </button>
      )}
    </div>
  );
}

export function Menu({
  products = BAKERY_PRODUCTS,
  selectedCategory,
  onSelectCategory,
  cartItems,
  onAddToCart,
  onDirectOrder,
  onOpenCart,
  onQuickView,
  onInquireTopic,
}: MenuProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('All');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' || product.category === selectedCategory;
      const matchesDietary =
        dietaryFilter === 'All' ||
        (dietaryFilter === 'Nut-Free' && product.nutFree) ||
        (dietaryFilter === 'Signature' && Boolean(product.isSignature));
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);
      return matchesCategory && matchesDietary && matchesQuery;
    });
  }, [products, selectedCategory, dietaryFilter, searchQuery]);

  const getQty = (id: string) => quantities[id] ?? 1;

  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(1, Math.min(24, (prev[id] ?? 1) + delta));
      return { ...prev, [id]: next };
    });
  };

  const handleAdd = (product: BakeryProduct) => {
    const qty = getQty(product.id);
    onAddToCart(product, qty);
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  };

  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalBagAmount = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <section className="bg-[#F4EDE2] py-10 sm:py-14 lg:py-16 min-h-[75vh]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Page Header */}
        <div className="max-w-2xl mx-auto text-center mb-8 sm:mb-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-3">
            DAILY OVEN MENU &amp; PICKUP INQUIRY
          </p>
          <h1 className="font-serif text-[clamp(2.2rem,4vw,3.4rem)] font-semibold text-[#281810] leading-[1.1] mb-3">
            Freshly Baked Daily
          </h1>
          <p className="text-[15px] sm:text-base leading-[1.7] text-[#5A493D]">
            Select your loaves, laminated pastries, and celebration cakes to
            prepare a pickup inquiry with our bakery counter.
          </p>
        </div>

        {/* Category Filters, Dietary Toggles & Search Bar */}
        <div className="space-y-4 pb-6 mb-8 border-b border-[#D8C7B3]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Bakery product categories"
              className="flex flex-wrap items-center gap-2"
            >
              {PRODUCT_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className={`px-4 py-2 rounded-full text-xs font-medium uppercase tracking-[0.12em] whitespace-nowrap transition-colors duration-200 ${
                      active
                        ? 'bg-[#875039] text-[#FAF6EF]'
                        : 'bg-[#FAF6EF] text-[#5A493D] border border-[#D8C7B3] hover:border-[#875039] hover:text-[#281810]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <label htmlFor="menu-search" className="sr-only">
                Search menu items
              </label>
              <Search
                className="w-4 h-4 text-[#746357] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.6}
              />
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search loaves, croissants, cakes..."
                className="w-full h-11 pl-10 pr-4 rounded-full bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] placeholder:text-[#746357] focus:outline-none focus:border-[#875039]"
              />
            </div>
          </div>

          {/* Dietary & Quick Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#746357] mr-1">
                Filter:
              </span>
              {DIETARY_FILTERS.map((filter) => {
                const active = dietaryFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setDietaryFilter(filter)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
                      active
                        ? 'bg-[#3B2419] text-[#FAF6EF]'
                        : 'bg-[#EDE2D3] text-[#5A493D] hover:text-[#281810]'
                    }`}
                  >
                    {filter === 'All' ? 'All Recipes' : filter}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onInquireTopic('Custom Celebration Cake')}
              className="text-xs font-medium uppercase tracking-[0.14em] text-[#875039] hover:text-[#281810] underline underline-offset-4"
            >
              Need a bespoke celebration cake? Open Cake Builder
            </button>
          </div>
        </div>

        {/* Active Bag Strip */}
        {totalBagCount > 0 && (
          <div className="mb-8 p-4 sm:px-6 rounded-sm bg-[#EDE2D3] border border-[#D8C7B3] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-[#281810]">
              <ShoppingBag className="w-4 h-4 text-[#875039] shrink-0" />
              <span>
                <strong className="tabular-nums">{totalBagCount}</strong>{' '}
                {totalBagCount === 1 ? 'item' : 'items'} in your pickup inquiry
                bag · Estimated total{' '}
                <strong className="tabular-nums">
                  ${totalBagAmount.toFixed(2)}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenCart}
              className="px-6 py-2.5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] whitespace-nowrap transition-colors"
            >
              REVIEW &amp; SUBMIT INQUIRY
            </button>
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-[#FAF6EF] rounded-sm border border-[#D8C7B3]/70">
            <p className="font-serif text-2xl text-[#281810] mb-2">
              No baked goods matched your search
            </p>
            <p className="text-sm text-[#5A493D] mb-6">
              Try clearing your filter or browsing our full morning selection.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDietaryFilter('All');
                onSelectCategory('All');
              }}
              className="px-6 py-3 rounded-full bg-[#875039] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em]"
            >
              SHOW ALL ITEMS
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product, index) => {
              const qty = getQty(product.id);
              const isJustAdded = justAddedId === product.id;

              return (
                <motion.article
                  key={product.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min(index * 0.04, 0.24),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group bg-[#FAF6EF] rounded-sm overflow-hidden shadow-[0_6px_24px_rgba(40,24,16,0.06)] flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onQuickView(product)}
                    aria-label={`View tasting notes for ${product.name}`}
                    className="relative block w-full aspect-[3/2] overflow-hidden bg-[#EDE2D3] text-left shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
                  >
                    <BakedImage
                      src={product.image}
                      alt={product.imageAlt}
                      className={`w-full h-full transition-transform duration-500 group-hover:scale-[1.04] ${
                        product.soldOut ? 'opacity-65 grayscale-[30%]' : ''
                      }`}
                    />
                    {product.soldOut && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-[#281810]/85 text-[#FAF6EF] text-[10.5px] font-medium uppercase tracking-[0.14em]">
                        Sold Out Today
                      </span>
                    )}
                  </button>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-[#746357] mb-1.5 min-h-[1rem]">
                      <span className="truncate">{product.category}</span>
                      {product.featuredNote && (
                        <span className="text-[#875039] shrink-0">
                          {product.featuredNote}
                        </span>
                      )}
                    </div>

                    <div className="flex items-start justify-between gap-3 mb-2 min-h-[3.15rem]">
                      <h2 className="font-serif text-lg sm:text-[19px] font-semibold text-[#281810] leading-snug line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onQuickView(product)}
                          className="text-left hover:text-[#875039] transition-colors"
                        >
                          {product.name}
                        </button>
                      </h2>
                      <span className="text-base font-semibold text-[#281810] tabular-nums shrink-0 pt-0.5">
                        ${product.price.toFixed(2)}
                      </span>
                    </div>

                    <ExpandableDescription text={product.description} />

                    <p className="mt-auto pt-1 text-xs text-[#746357]">
                      {product.unit} · Contains: {product.allergens}
                      {product.nutFree ? ' · Nut-Free' : ''}
                    </p>
                  </div>

                  <div className="px-4 sm:px-5 py-3.5 border-t border-[#D8C7B3]/50 flex items-center gap-2 shrink-0">
                    {product.soldOut ? (
                      <div className="w-full h-9 rounded-full bg-[#EDE2D3]/75 text-[#746357] text-[11px] font-medium uppercase tracking-[0.12em] flex items-center justify-center truncate px-3">
                        SOLD OUT · NEXT BAKE {product.ovenTime}
                      </div>
                    ) : (
                      <>
                        <div className="inline-flex items-center rounded-full border border-[#D8C7B3] bg-[#F4EDE2] shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustQty(product.id, -1)}
                            aria-label={`Decrease quantity for ${product.name}`}
                            className="w-7 h-9 flex items-center justify-center text-[#281810] hover:text-[#875039]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-medium tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQty(product.id, 1)}
                            aria-label={`Increase quantity for ${product.name}`}
                            className="w-7 h-9 flex items-center justify-center text-[#281810] hover:text-[#875039]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          aria-label={`Add ${product.name} to bag`}
                          className={`flex-1 h-9 px-2.5 rounded-full text-[10.5px] font-medium uppercase tracking-[0.1em] whitespace-nowrap inline-flex items-center justify-center gap-1 border transition-colors duration-200 ${
                            isJustAdded
                              ? 'bg-[#3B2419] border-[#3B2419] text-[#FAF6EF]'
                              : 'bg-[#FAF6EF] border-[#875039] text-[#875039] hover:bg-[#EDE2D3]'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>ADDED</span>
                            </>
                          ) : (
                            <span>+ BAG</span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onDirectOrder
                              ? onDirectOrder(product, qty)
                              : handleAdd(product)
                          }
                          className="flex-[1.2] h-9 px-3 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-[10.5px] font-medium uppercase tracking-[0.1em] whitespace-nowrap inline-flex items-center justify-center transition-colors duration-200"
                        >
                          ORDER NOW
                        </button>
                      </>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
