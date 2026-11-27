import { useState, type FormEvent } from 'react';
import { Instagram, Facebook, CheckCircle2 } from 'lucide-react';
import { BUSINESS_CONFIG, DEFAULT_SITE_SETTINGS } from '../data/business';
import type {
  BakerySiteSettings,
  PageRoute,
  ProductCategory,
} from '../types/bakery';
import { BrandMark } from './BrandMark';

interface FooterProps {
  settings?: BakerySiteSettings;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
}

export function Footer({
  settings = DEFAULT_SITE_SETTINGS,
  onNavigate,
  onSelectCategory,
  onOpenLegal,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribedMsg, setSubscribedMsg] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmed || !emailPattern.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = (await response.json()) as {
        subscribed?: boolean;
        alreadySubscribed?: boolean;
        error?: string;
      };
      if (!response.ok || !data.subscribed) {
        setError(data.error || 'Unable to subscribe right now.');
        return;
      }
      setSubscribedMsg(
        data.alreadySubscribed
          ? 'You are already subscribed to our seasonal bake notes.'
          : 'Thank you for subscribing. You will receive our seasonal bake notes and morning menu updates.'
      );
      setEmail('');
    } catch {
      setError('Network error while subscribing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#281810] text-[#EDE2D3]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-8">
        {/* Newsletter Band */}
        <div className="pb-9 mb-9 border-b border-[#FAF6EF]/12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6">
            <h3 className="font-serif text-2xl sm:text-[28px] font-semibold text-[#FAF6EF] mb-2">
              Get Fresh Updates
            </h3>
            <p className="text-sm sm:text-[15px] text-[#D8C7B3] max-w-[46ch]">
              Subscribe for bakery news, seasonal treats, and special offers.
            </p>
          </div>

          <div className="lg:col-span-6">
            {subscribedMsg ? (
              <div
                role="status"
                className="flex items-center gap-3 p-4 rounded-sm bg-[#3B2419] border border-[#B88652]/40 text-[#FAF6EF] text-sm"
              >
                <CheckCircle2 className="w-5 h-5 text-[#B88652] shrink-0" />
                <span>{subscribedMsg}</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                noValidate
                className="flex flex-col sm:flex-row gap-3"
              >
                <div className="flex-1">
                  <label htmlFor="footer-newsletter-email" className="sr-only">
                    Your email address
                  </label>
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Your email address"
                    aria-invalid={Boolean(error)}
                    className="w-full h-12 px-5 rounded-full bg-[#3B2419] border border-[#D8C7B3]/30 text-[#FAF6EF] placeholder:text-[#D8C7B3]/70 text-sm focus:outline-none focus:border-[#B88652]"
                  />
                  {error && (
                    <p role="alert" className="text-xs text-[#E8A587] mt-2 pl-4">
                      {error}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 px-7 rounded-full bg-[#875039] hover:bg-[#B88652] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EF]"
                >
                  {submitting ? 'SAVING...' : 'SUBSCRIBE'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* 4-Column Footer Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#FAF6EF]/12">
          {/* Column 1 — Brand */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5 mb-4">
              <BrandMark className="w-6 h-6 text-[#B88652]" />
              <span className="font-serif text-xl tracking-[0.06em] font-semibold text-[#FAF6EF]">
                {BUSINESS_CONFIG.brandName}
              </span>
            </div>
            <p className="text-sm leading-[1.7] text-[#D8C7B3] max-w-[34ch] mb-6">
              Artisan baking, thoughtful ingredients, and little moments of
              happiness.
            </p>
            <div className="flex items-center gap-3">
              <a
                href={BUSINESS_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow The Golden Crumb on Instagram"
                className="w-10 h-10 rounded-full border border-[#D8C7B3]/25 flex items-center justify-center text-[#EDE2D3] hover:border-[#B88652] hover:text-[#FAF6EF] transition-colors"
              >
                <Instagram className="w-4 h-4" strokeWidth={1.6} />
              </a>
              <a
                href={BUSINESS_CONFIG.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow The Golden Crumb on Facebook"
                className="w-10 h-10 rounded-full border border-[#D8C7B3]/25 flex items-center justify-center text-[#EDE2D3] hover:border-[#B88652] hover:text-[#FAF6EF] transition-colors"
              >
                <Facebook className="w-4 h-4" strokeWidth={1.6} />
              </a>
            </div>
          </div>

          {/* Column 2 — Explore */}
          <div className="lg:col-span-2">
            <h4 className="font-serif text-base font-semibold text-[#FAF6EF] mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-[#D8C7B3]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'home')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'our-story')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Our Story
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('menu')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Our Menu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'gallery')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Gallery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3 — Our Offerings */}
          <div className="lg:col-span-3">
            <h4 className="font-serif text-base font-semibold text-[#FAF6EF] mb-4">
              Our Offerings
            </h4>
            <ul className="space-y-2.5 text-sm text-[#D8C7B3]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Artisan Breads')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Artisan Breads
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Croissants & Pastries')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Croissants &amp; Pastries
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Custom Cakes')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Custom Cakes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('Cookies & Desserts')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Cookies &amp; Desserts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory('All')}
                  className="hover:text-[#FAF6EF] transition-colors"
                >
                  Seasonal Specials
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4 — Get in Touch */}
          <div className="lg:col-span-3">
            <h4 className="font-serif text-base font-semibold text-[#FAF6EF] mb-4">
              Get in Touch
            </h4>
            <address className="not-italic space-y-2.5 text-sm text-[#D8C7B3]">
              <p>
                {settings.addressLine1}
                <br />
                {settings.addressLine2}
              </p>
              <p>
                <a
                  href={`tel:${settings.phoneDisplay.replace(/[^+\d]/g, '')}`}
                  className="hover:text-[#FAF6EF] transition-colors tabular-nums"
                >
                  {settings.phoneDisplay}
                </a>
              </p>
              <p>
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:text-[#FAF6EF] transition-colors break-all"
                >
                  {settings.email}
                </a>
              </p>
              <p className="pt-1 text-xs text-[#B88652]">
                {settings.hoursShort}
              </p>
            </address>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D8C7B3]/80">
          <p>
            &copy; {new Date().getFullYear()} {BUSINESS_CONFIG.brandName}.
            Artisan Bakery &amp; Patisserie.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-[#FAF6EF] transition-colors"
            >
              Bakery Desk Portal
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#FAF6EF] transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#FAF6EF] transition-colors"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
