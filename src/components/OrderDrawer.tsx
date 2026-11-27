import { useState, useEffect, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  Search,
} from 'lucide-react';
import type { CartItem, OrderInquiryPayload } from '../types/bakery';
import { BakedImage } from './BakedImage';

interface OrderDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  acceptingOrders?: boolean;
  onClose: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onBrowseMenu: () => void;
}

interface TrackedOrderSummary {
  inquiryRef: string;
  firstName: string;
  fulfillmentType?: 'pickup' | 'delivery';
  pickupDate: string;
  pickupWindow: string;
  items: OrderInquiryPayload['items'];
  estimatedTotal: number;
  status: OrderInquiryPayload['status'];
  createdAt: string;
}

export function OrderDrawer({
  isOpen,
  items,
  acceptingOrders = true,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onBrowseMenu,
}: OrderDrawerProps) {
  const [activeTab, setActiveTab] = useState<'bag' | 'track'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>(
    'pickup'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupWindow, setPickupWindow] = useState('8:00 AM – 10:00 AM');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] =
    useState<OrderInquiryPayload | null>(null);

  // Order Lookup State
  const [lookupRef, setLookupRef] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [trackedOrder, setTrackedOrder] =
    useState<TrackedOrderSummary | null>(null);

  useEffect(() => {
    if (isOpen && items.length > 0 && submittedInquiry) {
      setSubmittedInquiry(null);
      setActiveTab('bag');
    }
  }, [isOpen, items.length, submittedInquiry]);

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

  const estimatedTotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
      !customerName.trim() ||
      !emailRegex.test(email.trim()) ||
      !phone.trim() ||
      !pickupDate
    ) {
      setFormError(
        'Please provide your name, a valid email, phone number, and preferred date.'
      );
      return;
    }

    if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 8) {
      setFormError('Please enter your complete street delivery address.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          fulfillmentType,
          deliveryAddress:
            fulfillmentType === 'delivery' ? deliveryAddress.trim() : '',
          pickupDate,
          pickupWindow,
          notes: notes.trim(),
          items: items.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await response.json()) as {
        order?: OrderInquiryPayload;
        error?: string;
        unavailableProductIds?: string[];
      };

      if (!response.ok || !data.order) {
        if (Array.isArray(data.unavailableProductIds)) {
          for (const badId of data.unavailableProductIds) {
            onRemoveItem(badId);
          }
        }
        setFormError(
          data.error || 'Unable to submit inquiry. Please check your details.'
        );
        setIsSubmitting(false);
        return;
      }

      setSubmittedInquiry(data.order);
      setLookupRef(data.order.inquiryRef);
      onClearCart();
    } catch {
      setFormError('Network error while contacting the bakery server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackOrder = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = lookupRef.trim().toUpperCase();
    if (!cleaned) {
      setLookupError('Enter your reference number (e.g. GC-1001).');
      return;
    }

    setLookupError('');
    setLookupLoading(true);
    setTrackedOrder(null);

    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(cleaned)}`
      );
      const data = (await response.json()) as {
        order?: TrackedOrderSummary;
        error?: string;
      };
      if (!response.ok || !data.order) {
        setLookupError(data.error || 'Order inquiry not found.');
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setLookupError('Unable to check order status right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const resetInquiry = () => {
    setSubmittedInquiry(null);
    setCustomerName('');
    setEmail('');
    setPhone('');
    setDeliveryAddress('');
    setPickupDate('');
    setNotes('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#281810]/55 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Order inquiry bag"
            className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-[#FAF6EF] text-[#281810] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-6 pt-4 pb-3 border-b border-[#D8C7B3]/80 shrink-0">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#281810]">
                    Your Bakery Order
                  </h2>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#746357]">
                    Pickup or Local Delivery · Pay on Confirmation
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close bakery bag"
                  className="w-10 h-10 rounded-full border border-[#D8C7B3] flex items-center justify-center hover:bg-[#EDE2D3] transition-colors"
                >
                  <X className="w-5 h-5" strokeWidth={1.6} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('bag')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
                    activeTab === 'bag'
                      ? 'bg-[#3B2419] text-[#FAF6EF]'
                      : 'bg-[#EDE2D3] text-[#5A493D] hover:text-[#281810]'
                  }`}
                >
                  Order Bag ({items.reduce((s, i) => s + i.quantity, 0)})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('track')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
                    activeTab === 'track'
                      ? 'bg-[#3B2419] text-[#FAF6EF]'
                      : 'bg-[#EDE2D3] text-[#5A493D] hover:text-[#281810]'
                  }`}
                >
                  Track Reference
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {activeTab === 'track' ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-serif text-2xl font-semibold text-[#281810] mb-1.5">
                      Check Inquiry Status
                    </h3>
                    <p className="text-sm text-[#5A493D] leading-relaxed">
                      Enter the reference code issued after submitting your
                      pickup request (for example, <span className="font-medium">GC-1001</span>).
                    </p>
                  </div>

                  <form onSubmit={handleTrackOrder} className="flex gap-2.5">
                    <label htmlFor="track-ref-input" className="sr-only">
                      Inquiry Reference Number
                    </label>
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-[#746357] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="track-ref-input"
                        type="text"
                        value={lookupRef}
                        onChange={(e) => setLookupRef(e.target.value)}
                        placeholder="GC-1001"
                        className="w-full h-11 pl-10 pr-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm uppercase text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="px-5 h-11 rounded-full bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] whitespace-nowrap transition-colors"
                    >
                      {lookupLoading ? 'CHECKING...' : 'LOOKUP'}
                    </button>
                  </form>

                  {lookupError && (
                    <p role="alert" className="text-xs font-medium text-[#875039]">
                      {lookupError}
                    </p>
                  )}

                  {trackedOrder && (
                    <div className="p-5 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] space-y-4">
                      <div className="flex items-start justify-between gap-3 border-b border-[#D8C7B3]/70 pb-3">
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-[#746357]">
                            Reference #{trackedOrder.inquiryRef}
                          </span>
                          <h4 className="font-serif text-xl font-semibold text-[#281810]">
                            Pickup for {trackedOrder.firstName}
                          </h4>
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#875039]">
                          {trackedOrder.status}
                        </span>
                      </div>

                      <p className="text-sm text-[#5A493D]">
                        Scheduled: <strong className="text-[#281810]">{trackedOrder.pickupDate}</strong> ·{' '}
                        {trackedOrder.pickupWindow}
                      </p>

                      <div className="space-y-2 text-sm border-t border-[#D8C7B3]/70 pt-3">
                        {trackedOrder.items.map((item) => (
                          <div
                            key={item.productId}
                            className="flex justify-between text-[#5A493D]"
                          >
                            <span>
                              {item.quantity} &times; {item.name}
                            </span>
                            <span className="tabular-nums font-medium text-[#281810]">
                              ${item.lineTotal.toFixed(2)}
                            </span>
                          </div>
                        ))}
                        <div className="flex justify-between pt-2 border-t border-[#D8C7B3]/70 font-semibold text-[#281810]">
                          <span>Estimated Counter Total</span>
                          <span className="tabular-nums">
                            ${trackedOrder.estimatedTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : submittedInquiry ? (
                <div className="py-4 space-y-6">
                  <div className="p-6 rounded-sm bg-[#EDE2D3] border border-[#D8C7B3]">
                    <div className="flex items-center gap-3 mb-3 text-[#875039]">
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <span className="text-xs font-medium uppercase tracking-[0.16em]">
                        Saved on Bakery Desk · Ref #{submittedInquiry.inquiryRef}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[#281810] mb-2">
                      Thank you, {submittedInquiry.customerName}.
                    </h3>
                    <p className="text-sm leading-[1.65] text-[#5A493D]">
                      Your{' '}
                      {submittedInquiry.fulfillmentType === 'delivery'
                        ? 'local delivery'
                        : 'bakery pickup'}{' '}
                      order has been saved for{' '}
                      <strong>{submittedInquiry.pickupDate}</strong> (
                      {submittedInquiry.pickupWindow}). Status:{' '}
                      <strong>{submittedInquiry.status}</strong>.
                    </p>
                  </div>

                  <div className="border-t border-[#D8C7B3] pt-5 space-y-2.5 text-sm">
                    <h4 className="font-serif text-base font-semibold text-[#281810]">
                      Requested Items
                    </h4>
                    {submittedInquiry.items.map((item) => (
                      <div
                        key={item.productId}
                        className="flex justify-between text-[#5A493D]"
                      >
                        <span>
                          {item.quantity} &times; {item.name}
                        </span>
                        <span className="tabular-nums font-medium text-[#281810]">
                          ${item.lineTotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-3 border-t border-[#D8C7B3]/70 font-semibold text-[#281810]">
                      <span>Estimated Bakery Total</span>
                      <span className="tabular-nums">
                        ${submittedInquiry.estimatedTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedInquiry(null);
                        setActiveTab('track');
                      }}
                      className="flex-1 py-3 rounded-full border border-[#875039]/45 text-[#281810] hover:bg-[#EDE2D3] text-xs font-medium uppercase tracking-[0.14em] transition-colors"
                    >
                      TRACK STATUS
                    </button>
                    <button
                      type="button"
                      onClick={resetInquiry}
                      className="flex-1 py-3 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] transition-colors"
                    >
                      RETURN TO BAKERY
                    </button>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center px-4">
                  <div className="w-14 h-14 rounded-full bg-[#EDE2D3] text-[#875039] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-6 h-6" strokeWidth={1.6} />
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#281810] mb-2">
                    Your Bag Is Empty
                  </h3>
                  <p className="text-sm text-[#5A493D] max-w-[30ch] mb-6 leading-[1.6]">
                    Explore our morning loaves, laminated croissants, and
                    celebration cakes to build a pickup inquiry.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBrowseMenu();
                    }}
                    className="px-7 py-3 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                  >
                    BROWSE OUR MENU
                  </button>
                </div>
              ) : (
                <div className="space-y-8">
                  <ul className="divide-y divide-[#D8C7B3]/70">
                    {items.map(({ product, quantity }) => (
                      <li key={product.id} className="py-4 flex gap-4">
                        <div className="w-20 h-20 rounded-sm overflow-hidden bg-[#EDE2D3] shrink-0">
                          <BakedImage
                            src={product.image}
                            alt={product.imageAlt}
                            className="w-full h-full"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-serif text-base font-semibold text-[#281810] leading-snug">
                              {product.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              aria-label={`Remove ${product.name}`}
                              className="text-[#746357] hover:text-[#875039] p-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <p className="text-xs text-[#746357] mt-0.5">
                            {product.unit} · ${product.price.toFixed(2)} each
                          </p>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#D8C7B3] rounded-full bg-[#F4EDE2]">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, -1)}
                                aria-label={`Decrease quantity of ${product.name}`}
                                className="w-8 h-8 flex items-center justify-center text-[#281810] hover:text-[#875039]"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs font-medium tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, 1)}
                                aria-label={`Increase quantity of ${product.name}`}
                                className="w-8 h-8 flex items-center justify-center text-[#281810] hover:text-[#875039]"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-semibold text-[#281810] tabular-nums">
                              ${(product.price * quantity).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="pt-6 border-t border-[#D8C7B3] space-y-4"
                  >
                    <div className="flex items-center justify-between text-base font-semibold text-[#281810] pb-2">
                      <span>Estimated Order Total</span>
                      <span className="font-serif text-xl tabular-nums">
                        ${estimatedTotal.toFixed(2)}
                      </span>
                    </div>

                    <div>
                      <span className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5">
                        Fulfillment Method
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFulfillmentType('pickup')}
                          className={`h-10 rounded-sm border text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                            fulfillmentType === 'pickup'
                              ? 'bg-[#3B2419] border-[#3B2419] text-[#FAF6EF]'
                              : 'bg-[#F4EDE2] border-[#D8C7B3] text-[#5A493D] hover:text-[#281810]'
                          }`}
                        >
                          Bakery Pickup
                        </button>
                        <button
                          type="button"
                          onClick={() => setFulfillmentType('delivery')}
                          className={`h-10 rounded-sm border text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                            fulfillmentType === 'delivery'
                              ? 'bg-[#3B2419] border-[#3B2419] text-[#FAF6EF]'
                              : 'bg-[#F4EDE2] border-[#D8C7B3] text-[#5A493D] hover:text-[#281810]'
                          }`}
                        >
                          Local Delivery
                        </button>
                      </div>
                    </div>

                    {fulfillmentType === 'delivery' && (
                      <div>
                        <label
                          htmlFor="inquiry-delivery-address"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          Delivery Street Address *
                        </label>
                        <input
                          id="inquiry-delivery-address"
                          type="text"
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Street address, apt/suite, neighborhood"
                          className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="inquiry-name"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="inquiry-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Clara Bennett"
                        className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="inquiry-email"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          Email *
                        </label>
                        <input
                          id="inquiry-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inquiry-phone"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          Phone *
                        </label>
                        <input
                          id="inquiry-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="(503) 248-0192"
                          className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="inquiry-date"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          {fulfillmentType === 'delivery'
                            ? 'Delivery Date *'
                            : 'Pickup Date *'}
                        </label>
                        <input
                          id="inquiry-date"
                          type="date"
                          required
                          value={pickupDate}
                          onChange={(e) => setPickupDate(e.target.value)}
                          className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inquiry-window"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          Time Window
                        </label>
                        <select
                          id="inquiry-window"
                          value={pickupWindow}
                          onChange={(e) => setPickupWindow(e.target.value)}
                          className="w-full h-11 px-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        >
                          <option value="8:00 AM – 10:00 AM">
                            8:00 AM – 10:00 AM
                          </option>
                          <option value="10:00 AM – 1:00 PM">
                            10:00 AM – 1:00 PM
                          </option>
                          <option value="1:00 PM – 4:00 PM">
                            1:00 PM – 4:00 PM
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="inquiry-notes"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        Dietary or Delivery Notes
                      </label>
                      <textarea
                        id="inquiry-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Optional gate code, slicing preference, or allergy notes"
                        className="w-full p-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>

                    {formError && (
                      <p
                        role="alert"
                        className="text-xs text-[#875039] font-medium"
                      >
                        {formError}
                      </p>
                    )}

                    {!acceptingOrders && (
                      <p className="text-xs font-medium text-[#875039] bg-[#EDE2D3] px-3 py-2.5 rounded-sm">
                        Online orders are temporarily paused while our morning
                        counter catches up. Please call us directly.
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting || !acceptingOrders}
                      className="w-full py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                    >
                      {isSubmitting ? 'PLACING ORDER...' : 'PLACE ORDER'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
