import { useState, useEffect, useCallback } from 'react';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Header } from './components/Header';
import { MobileMenu } from './components/MobileMenu';
import { Footer } from './components/Footer';
import { OrderDrawer } from './components/OrderDrawer';
import { ProductQuickViewModal } from './components/ProductQuickViewModal';
import { LegalModal } from './components/LegalModal';
import { BackToTop } from './components/BackToTop';
import { BakeryChatbot } from './components/BakeryChatbot';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { Contact } from './pages/Contact';
import { AdminDesk } from './pages/AdminDesk';
import { BAKERY_PRODUCTS } from './data/products';
import { DEFAULT_SITE_SETTINGS } from './data/business';
import type {
  BakeryProduct,
  BakerySiteSettings,
  CartItem,
  ContactTopic,
  PageRoute,
  ProductCategory,
} from './types/bakery';

const BAG_STORAGE_KEY = 'golden_crumb_bag_v1';

const HOME_SECTION_IDS = [
  'home',
  'our-story',
  'visit',
  'gallery',
  'our-craft',
];

function parseLocationRoute(): { route: PageRoute; sectionId: string } {
  if (typeof window === 'undefined') {
    return { route: 'home', sectionId: 'home' };
  }
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash.replace(/^#/, '');

  if (pathname === '/menu') return { route: 'menu', sectionId: 'home' };
  if (pathname === '/contact') return { route: 'contact', sectionId: 'home' };
  if (pathname === '/admin') return { route: 'admin', sectionId: 'home' };

  const sectionId = HOME_SECTION_IDS.includes(hash) ? hash : 'home';
  return { route: 'home', sectionId };
}

function buildRouteUrl(route: PageRoute, sectionId?: string): string {
  if (route === 'menu') return '/menu';
  if (route === 'contact') return '/contact';
  if (route === 'admin') return '/admin';
  if (sectionId && sectionId !== 'home') {
    return `/#${sectionId}`;
  }
  return '/';
}

function loadSavedBag(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is CartItem =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          Boolean(entry.product) &&
          typeof entry.product.id === 'string' &&
          entry.product.id.trim().length > 0 &&
          typeof entry.quantity === 'number' &&
          Number.isFinite(entry.quantity) &&
          entry.quantity >= 1
      )
      .map((entry) => ({
        product: entry.product,
        quantity: Math.min(48, Math.floor(entry.quantity)),
      }));
  } catch {
    return [];
  }
}

export default function App() {
  const initialLocation = parseLocationRoute();
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(
    initialLocation.route
  );
  const [activeSection, setActiveSection] = useState<string>(
    initialLocation.sectionId
  );
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>('All');
  const [contactTopic, setContactTopic] = useState<ContactTopic>(
    'Custom Celebration Cake'
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(loadSavedBag);
  const [quickViewProduct, setQuickViewProduct] =
    useState<BakeryProduct | null>(null);
  const [products, setProducts] = useState<BakeryProduct[]>(BAKERY_PRODUCTS);
  const [siteSettings, setSiteSettings] = useState<BakerySiteSettings>(
    DEFAULT_SITE_SETTINGS
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (!res.ok) return;
      const data = (await res.json()) as {
        products?: BakeryProduct[];
        settings?: BakerySiteSettings;
      };
      if (Array.isArray(data.products) && data.products.length > 0) {
        const liveProducts = data.products;
        setProducts(liveProducts);
        const byId = new Map(liveProducts.map((p) => [p.id, p]));
        setCartItems((prev) => {
          const next: CartItem[] = [];
          let changed = false;
          for (const item of prev) {
            const live = byId.get(item.product?.id);
            if (!live || live.soldOut) {
              changed = true;
              continue;
            }
            const safeQty = Math.min(
              48,
              Math.max(1, Math.floor(item.quantity || 1))
            );
            if (
              safeQty !== item.quantity ||
              live.price !== item.product.price ||
              live.name !== item.product.name
            ) {
              changed = true;
            }
            next.push({ product: live, quantity: safeQty });
          }
          return changed ? next : prev;
        });
      }
      if (data.settings) {
        setSiteSettings(data.settings);
      }
    } catch {
      // Keep static fallback if network fails
    }
  }, []);

  useEffect(() => {
    void refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    if (isCartOpen) {
      void refreshProducts();
    }
  }, [isCartOpen, refreshProducts]);

  useEffect(() => {
    if (
      initialLocation.route === 'home' &&
      initialLocation.sectionId !== 'home'
    ) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(initialLocation.sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [initialLocation.route, initialLocation.sectionId]);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseLocationRoute();
      setCurrentRoute(parsed.route);
      setActiveSection(parsed.sectionId);
      if (parsed.route === 'home' && parsed.sectionId !== 'home') {
        requestAnimationFrame(() => {
          setTimeout(() => {
            const el = document.getElementById(parsed.sectionId);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 40);
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [cartItems]);

  const navigate = useCallback((route: PageRoute, sectionId?: string) => {
    setCurrentRoute(route);
    const nextUrl = buildRouteUrl(route, sectionId);
    const currentFull = `${window.location.pathname}${window.location.hash}`;
    if (currentFull !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }

    if (route === 'home' && sectionId) {
      setActiveSection(sectionId);
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 40);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectCategory = useCallback(
    (category: ProductCategory) => {
      setSelectedCategory(category);
      navigate('menu');
    },
    [navigate]
  );

  const handleInquireTopic = useCallback(
    (topic: ContactTopic) => {
      setContactTopic(topic);
      navigate('contact');
    },
    [navigate]
  );

  useEffect(() => {
    if (currentRoute !== 'home') return;

    const elements = HOME_SECTION_IDS.map((id) =>
      document.getElementById(id)
    ).filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [currentRoute]);

  const handleAddToCart = useCallback(
    (product: BakeryProduct, quantity: number) => {
      if (product.soldOut) return;
      const safeAdd = Math.max(1, Math.min(48, Math.floor(quantity || 1)));
      setCartItems((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id
              ? {
                  ...item,
                  product,
                  quantity: Math.min(48, item.quantity + safeAdd),
                }
              : item
          );
        }
        return [...prev, { product, quantity: safeAdd }];
      });
    },
    []
  );

  const handleDirectOrder = useCallback(
    (product: BakeryProduct, quantity: number) => {
      if (product.soldOut) return;
      handleAddToCart(product, quantity);
      setIsCartOpen(true);
    },
    [handleAddToCart]
  );

  const handleUpdateQuantity = useCallback(
    (productId: string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.product.id === productId
              ? { ...item, quantity: Math.min(48, item.quantity + delta) }
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const handleRemoveItem = useCallback((productId: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.product.id !== productId)
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  if (currentRoute === 'admin') {
    return (
      <AdminDesk
        onBackToStore={() => navigate('home', 'home')}
        onCatalogUpdated={refreshProducts}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EDE2] text-[#281810]">
      <AnnouncementBar settings={siteSettings} />

      <Header
        currentRoute={currentRoute}
        activeSection={activeSection}
        cartCount={cartCount}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      <main className="flex-1">
        {currentRoute === 'home' && (
          <Home
            products={products}
            settings={siteSettings}
            onNavigate={navigate}
            onSelectCategory={handleSelectCategory}
            onAddToCart={handleAddToCart}
            onDirectOrder={handleDirectOrder}
            onQuickView={setQuickViewProduct}
            onInquireTopic={handleInquireTopic}
          />
        )}
        {currentRoute === 'menu' && (
          <Menu
            products={products}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onDirectOrder={handleDirectOrder}
            onOpenCart={() => setIsCartOpen(true)}
            onQuickView={setQuickViewProduct}
            onInquireTopic={handleInquireTopic}
          />
        )}
        {currentRoute === 'contact' && (
          <Contact initialTopic={contactTopic} settings={siteSettings} />
        )}
      </main>

      <Footer
        settings={siteSettings}
        onNavigate={navigate}
        onSelectCategory={handleSelectCategory}
        onOpenLegal={setLegalDoc}
      />

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        onNavigate={navigate}
      />

      <OrderDrawer
        isOpen={isCartOpen}
        items={cartItems}
        acceptingOrders={siteSettings.acceptingOrders}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onBrowseMenu={() => navigate('menu')}
      />

      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        onDirectOrder={handleDirectOrder}
        onInquireCustomCake={() => handleInquireTopic('Custom Celebration Cake')}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />

      <BakeryChatbot
        onNavigate={navigate}
        onInquireCustomCake={() => handleInquireTopic('Custom Celebration Cake')}
      />

      <BackToTop />
    </div>
  );
}
