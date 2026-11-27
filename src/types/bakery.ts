export type PageRoute = 'home' | 'menu' | 'contact' | 'admin';

export type ProductCategory =
  | 'All'
  | 'Artisan Breads'
  | 'Croissants & Pastries'
  | 'Custom Cakes'
  | 'Cookies & Desserts';

export type DietaryFilter = 'All' | 'Nut-Free' | 'Signature';

export type ContactTopic =
  | 'Custom Celebration Cake'
  | 'Morning Catering & Pastry Trays'
  | 'General Bakery Question'
  | 'Allergens & Ingredients';

export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Ready for Pickup'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export type InquiryStatus = 'New' | 'Reviewed' | 'Scheduled' | 'Closed';

export interface BakeryProduct {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  price: number;
  unit: string;
  description: string;
  tastingNotes: string;
  ovenTime: string;
  allergens: string;
  nutFree: boolean;
  isSignature?: boolean;
  isCustom?: boolean;
  soldOut?: boolean;
  image: string;
  imageAlt: string;
  featuredNote?: string;
}

export interface ProductOverride {
  price?: number;
  soldOut?: boolean;
  ovenTime?: string;
  featuredNote?: string;
}

export interface BakerySiteSettings {
  announcement: string;
  hoursShort: string;
  phoneDisplay: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  acceptingOrders: boolean;
}

export interface CartItem {
  product: BakeryProduct;
  quantity: number;
}

export interface TestimonialItem {
  id: string;
  name: string;
  initials: string;
  neighborhood: string;
  quote: string;
  rating: number;
}

export interface OrderLineSummary {
  productId: string;
  name: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderInquiryPayload {
  inquiryRef: string;
  customerName: string;
  email?: string;
  phone?: string;
  fulfillmentType?: 'pickup' | 'delivery';
  deliveryAddress?: string;
  pickupDate: string;
  pickupWindow: string;
  notes: string;
  items: OrderLineSummary[];
  estimatedTotal: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CakeConfigSummary {
  sizeId: '6-inch' | '8-inch' | 'two-tier';
  sizeLabel: string;
  serves: string;
  estimatedPrice: number;
  flavor: string;
  finish: string;
  inscription: string;
}

export interface ContactInquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: ContactTopic;
  eventDate: string;
  message: string;
  cakeConfig?: CakeConfigSummary;
  status: InquiryStatus;
  createdAt: string;
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

export interface OvenBatchItem {
  time: string;
  title: string;
  detail: string;
}
