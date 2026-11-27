import { BrandMark } from './BrandMark';
import { FeatureCard } from './FeatureCard';
import type { ProductCategory } from '../types/bakery';

interface WhyChooseUsProps {
  onSelectCategory: (category: ProductCategory) => void;
}

const FEATURE_CARDS: Array<{
  title: string;
  description: string;
  ctaLabel: string;
  category: ProductCategory;
  image: string;
  imageAlt: string;
}> = [
  {
    title: 'Artisan Breads',
    description:
      'Naturally crafted breads made with carefully selected ingredients, traditional techniques, and plenty of time.',
    ctaLabel: 'DISCOVER BREADS',
    category: 'Artisan Breads',
    image: '/src/assets/images/card_artisan_breads_1795693780742.jpg',
    imageAlt:
      'Sliced artisan sourdough loaf with golden blistered crust and open tender crumb on wood board',
  },
  {
    title: 'Sweet Pastries',
    description:
      'Indulge in handcrafted pastries with delicate layers, rich flavors, and irresistible textures.',
    ctaLabel: 'EXPLORE PASTRIES',
    category: 'Croissants & Pastries',
    image: '/src/assets/images/card_sweet_pastries_1795693780909.jpg',
    imageAlt:
      'Assorted pain au chocolat, almond croissant, and glazed fruit danish on an ivory ceramic platter',
  },
  {
    title: 'Custom Cakes',
    description:
      'Celebrate life’s special moments with beautifully designed cakes made especially for you.',
    ctaLabel: 'VIEW CAKES',
    category: 'Custom Cakes',
    image: '/src/assets/images/card_custom_cakes_1795693782081.jpg',
    imageAlt:
      'Petite artisan celebration cake frosted in ivory buttercream topped with fresh raspberries',
  },
];

export function WhyChooseUs({ onSelectCategory }: WhyChooseUsProps) {
  return (
    <section
      id="our-story"
      className="bg-[#EDE2D3] py-12 sm:py-16 lg:py-20 border-y border-[#D8C7B3]/50"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <div className="inline-flex items-center justify-center text-[#875039] mb-4">
            <BrandMark className="w-7 h-7" />
          </div>

          <h2 className="font-serif text-[clamp(1.85rem,3.4vw,2.95rem)] font-semibold text-[#281810] leading-[1.15] mb-4">
            Why Choose Us?
          </h2>

          <p className="text-[15px] sm:text-base leading-[1.7] text-[#5A493D] max-w-[52ch] mx-auto">
            Every creation tells a story of passion, patience, and exceptional
            ingredients. Discover the difference that thoughtful baking makes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {FEATURE_CARDS.map((card, idx) => (
            <FeatureCard
              key={card.title}
              index={idx}
              title={card.title}
              description={card.description}
              ctaLabel={card.ctaLabel}
              image={card.image}
              imageAlt={card.imageAlt}
              onAction={() => onSelectCategory(card.category)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
