import { Hero } from '../components/Hero';
import { WhyChooseUs } from '../components/WhyChooseUs';
import { TodaysCounter } from '../components/TodaysCounter';
import { VisitSection } from '../components/VisitSection';
import { BakeryGallery } from '../components/BakeryGallery';
import { BakingProcess } from '../components/BakingProcess';
import { Testimonials } from '../components/Testimonials';
import { FinalCTA } from '../components/FinalCTA';
import type {
  BakeryProduct,
  BakerySiteSettings,
  ContactTopic,
  PageRoute,
  ProductCategory,
} from '../types/bakery';

interface HomeProps {
  products?: BakeryProduct[];
  settings?: BakerySiteSettings;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onAddToCart: (product: BakeryProduct, quantity: number) => void;
  onDirectOrder?: (product: BakeryProduct, quantity: number) => void;
  onQuickView: (product: BakeryProduct) => void;
  onInquireTopic: (topic: ContactTopic) => void;
}

export function Home({
  products,
  settings,
  onNavigate,
  onSelectCategory,
  onAddToCart,
  onDirectOrder,
  onQuickView,
  onInquireTopic,
}: HomeProps) {
  return (
    <>
      <Hero onNavigate={onNavigate} />
      <WhyChooseUs onSelectCategory={onSelectCategory} />
      <TodaysCounter
        products={products}
        onAddToCart={onAddToCart}
        onDirectOrder={onDirectOrder}
        onQuickView={onQuickView}
        onNavigate={onNavigate}
      />
      <VisitSection settings={settings} onNavigate={onNavigate} />
      <BakeryGallery onNavigate={onNavigate} onQuickView={onQuickView} />
      <BakingProcess onInquireTopic={onInquireTopic} />
      <Testimonials />
      <FinalCTA onNavigate={onNavigate} />
    </>
  );
}
