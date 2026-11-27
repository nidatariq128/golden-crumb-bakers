import { useState, useEffect } from 'react';
import { Menu, ShoppingBag } from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/business';
import type { PageRoute } from '../types/bakery';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  currentRoute: PageRoute;
  activeSection: string;
  cartCount: number;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
  onOpenCart: () => void;
  onOpenMobileMenu: () => void;
}

const NAV_ITEMS: Array<{
  label: string;
  route: PageRoute;
  sectionId?: string;
}> = [
  { label: 'Home', route: 'home', sectionId: 'home' },
  { label: 'Our Story', route: 'home', sectionId: 'our-story' },
  { label: 'Menu', route: 'menu' },
  { label: 'Our Craft', route: 'home', sectionId: 'our-craft' },
  { label: 'Gallery', route: 'home', sectionId: 'gallery' },
  { label: 'Contact', route: 'contact' },
];

export function Header({
  currentRoute,
  activeSection,
  cartCount,
  onNavigate,
  onOpenCart,
  onOpenMobileMenu,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isItemActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.route === 'menu') return currentRoute === 'menu';
    if (item.route === 'contact') return currentRoute === 'contact';
    if (currentRoute !== 'home') return false;
    return activeSection === item.sectionId;
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 border-b ${
        scrolled
          ? 'bg-[#FAF6EF]/95 backdrop-blur-md border-[#D8C7B3]/85 shadow-[0_4px_20px_rgba(40,24,16,0.06)]'
          : 'bg-[#FAF6EF] border-[#D8C7B3]/60'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 h-14 flex items-center justify-between gap-6">
        {/* Compact Single-Line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home', 'home')}
          className="inline-flex items-center gap-2 text-left group shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#875039]"
          aria-label="The Golden Crumb Home"
        >
          <BrandMark className="w-[18px] h-[18px] text-[#875039] transition-transform duration-300 group-hover:scale-105 shrink-0" />
          <span className="font-serif text-[15px] sm:text-base lg:text-[17px] tracking-[0.09em] font-semibold text-[#281810] leading-none whitespace-nowrap">
            {BUSINESS_CONFIG.brandName}
          </span>
        </button>

        {/* Refined Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.route, item.sectionId)}
                className={`relative py-1.5 text-[11.5px] font-medium uppercase tracking-[0.15em] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#875039] after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-[#875039] after:transition-all after:duration-250 ${
                  active
                    ? 'text-[#281810] after:w-full'
                    : 'text-[#6A574A] hover:text-[#281810] after:w-0 hover:after:w-full'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open order inquiry bag (${cartCount} items)`}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#D8C7B3]/90 bg-[#F4EDE2] text-[#281810] hover:border-[#875039] hover:text-[#875039] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
          >
            <ShoppingBag className="w-[15px] h-[15px]" strokeWidth={1.7} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#875039] text-[#FAF6EF] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="hidden sm:inline-flex items-center justify-center px-4.5 py-2 rounded-full bg-[#3B2419] hover:bg-[#875039] text-[#FAF6EF] text-[11px] font-medium uppercase tracking-[0.15em] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
          >
            ORDER ONLINE
          </button>

          {/* Compact Mobile Menu Toggle */}
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#D8C7B3]/90 bg-[#FAF6EF] text-[#281810] hover:bg-[#EDE2D3] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
          >
            <Menu className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>
      </div>
    </header>
  );
}
