import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, MapPin, Clock, Phone, Instagram, Facebook } from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/business';
import type { PageRoute } from '../types/bakery';
import { BrandMark } from './BrandMark';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

const MOBILE_LINKS: Array<{
  label: string;
  route: PageRoute;
  sectionId?: string;
}> = [
  { label: 'Home', route: 'home', sectionId: 'home' },
  { label: 'Our Story', route: 'home', sectionId: 'our-story' },
  { label: 'Menu & Order', route: 'menu' },
  { label: 'Our Craft', route: 'home', sectionId: 'our-craft' },
  { label: 'Gallery', route: 'home', sectionId: 'gallery' },
  { label: 'Contact & Visit', route: 'contact' },
];

export function MobileMenu({ isOpen, onClose, onNavigate }: MobileMenuProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const handleLinkClick = (route: PageRoute, sectionId?: string) => {
    onClose();
    onNavigate(route, sectionId);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#281810]/50 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Mobile navigation"
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-[#FAF6EF] text-[#281810] shadow-2xl flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between px-6 h-16 border-b border-[#D8C7B3]/70">
                <div className="flex items-center gap-2">
                  <BrandMark className="w-5 h-5 text-[#875039]" />
                  <span className="font-serif text-base font-semibold tracking-[0.06em]">
                    {BUSINESS_CONFIG.brandName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation menu"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#D8C7B3] text-[#281810] hover:bg-[#EDE2D3] transition-colors"
                >
                  <X className="w-5 h-5" strokeWidth={1.6} />
                </button>
              </div>

              <nav className="px-6 py-6 flex flex-col divide-y divide-[#D8C7B3]/50">
                {MOBILE_LINKS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleLinkClick(item.route, item.sectionId)}
                    className="py-4 text-left font-serif text-2xl text-[#281810] hover:text-[#875039] transition-colors flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    <span className="text-xs font-sans uppercase tracking-[0.16em] text-[#746357]">
                      Explore
                    </span>
                  </button>
                ))}
              </nav>

              <div className="px-6 pb-6">
                <button
                  type="button"
                  onClick={() => handleLinkClick('menu')}
                  className="w-full py-3.5 px-6 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                >
                  ORDER ONLINE
                </button>
              </div>
            </div>

            <div className="px-6 py-6 bg-[#EDE2D3] border-t border-[#D8C7B3] space-y-3 text-xs text-[#5A493D]">
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#875039] shrink-0" />
                <span>{BUSINESS_CONFIG.hoursShort}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#875039] shrink-0" />
                <span>{BUSINESS_CONFIG.fullAddress}</span>
              </p>
              <a
                href={BUSINESS_CONFIG.phoneHref}
                className="flex items-center gap-2 hover:text-[#281810]"
              >
                <Phone className="w-4 h-4 text-[#875039] shrink-0" />
                <span>{BUSINESS_CONFIG.phoneDisplay}</span>
              </a>
              <div className="flex items-center gap-4 pt-2">
                <a
                  href={BUSINESS_CONFIG.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="inline-flex items-center gap-1.5 hover:text-[#875039]"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
                <a
                  href={BUSINESS_CONFIG.social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="inline-flex items-center gap-1.5 hover:text-[#875039]"
                >
                  <Facebook className="w-4 h-4" />
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
