import type { BakerySiteSettings } from '../types/bakery';

export interface BusinessConfig {
  brandName: string;
  tagline: string;
  announcement: string;
  addressLine1: string;
  addressLine2: string;
  fullAddress: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  hoursShort: string;
  hoursDetailed: Array<{ days: string; hours: string }>;
  mapsDirectionsUrl: string;
  social: {
    instagram: string;
    facebook: string;
  };
}

export const BUSINESS_CONFIG: BusinessConfig = {
  brandName: 'THE GOLDEN CRUMB',
  tagline: 'ARTISAN BAKERY & PATISSERIE',
  announcement: 'FRESHLY BAKED EVERY MORNING — MADE WITH LOVE.',
  addressLine1: '142 Linden Square, Suite B',
  addressLine2: 'Brookside Quarter, Portland, OR 97205',
  fullAddress: '142 Linden Square, Brookside Quarter',
  phoneDisplay: '(503) 248-0192',
  phoneHref: 'tel:+15032480192',
  email: 'hello@thegoldencrumb.com',
  hoursShort: 'Tue–Sun: 7:00 AM – 6:00 PM',
  hoursDetailed: [
    { days: 'Tuesday – Friday', hours: '7:00 AM – 6:00 PM' },
    { days: 'Saturday – Sunday', hours: '7:30 AM – 5:00 PM' },
    { days: 'Monday', hours: 'Closed for Starter Rest' },
  ],
  mapsDirectionsUrl:
    'https://www.google.com/maps/search/?api=1&query=Linden+Square+Portland+OR',
  social: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
  },
};

export const DEFAULT_SITE_SETTINGS: BakerySiteSettings = {
  announcement: BUSINESS_CONFIG.announcement,
  hoursShort: BUSINESS_CONFIG.hoursShort,
  phoneDisplay: BUSINESS_CONFIG.phoneDisplay,
  email: BUSINESS_CONFIG.email,
  addressLine1: BUSINESS_CONFIG.addressLine1,
  addressLine2: BUSINESS_CONFIG.addressLine2,
  acceptingOrders: true,
};
