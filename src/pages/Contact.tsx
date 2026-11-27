import { useState, useEffect, type FormEvent } from 'react';
import { MapPin, Phone, Mail, Clock, CheckCircle2, Cake } from 'lucide-react';
import { BUSINESS_CONFIG, DEFAULT_SITE_SETTINGS } from '../data/business';
import type { BakerySiteSettings, ContactTopic } from '../types/bakery';
import { BakedImage } from '../components/BakedImage';

interface ContactProps {
  initialTopic?: ContactTopic;
  settings?: BakerySiteSettings;
}

const CAKE_SIZES = [
  { id: '6-inch', label: '6" Petite', serves: '8–10 guests', price: 68 },
  { id: '8-inch', label: '8" Classic', serves: '14–18 guests', price: 96 },
  { id: 'two-tier', label: 'Two-Tier', serves: '30–40 guests', price: 165 },
] as const;

const CAKE_FLAVORS = [
  'Vanilla Bean & Fresh Raspberry',
  'Almond Olive Oil & Lemon Curd',
  'Dark Chocolate & Roasted Hazelnut',
] as const;

const CAKE_FINISHES = [
  'Ivory Swiss Meringue Buttercream',
  'Whipped Chantilly & Seasonal Berries',
] as const;

export function Contact({
  initialTopic = 'Custom Celebration Cake',
  settings = DEFAULT_SITE_SETTINGS,
}: ContactProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');

  // Custom Cake Configurator State
  const [cakeSizeId, setCakeSizeId] =
    useState<(typeof CAKE_SIZES)[number]['id']>('6-inch');
  const [cakeFlavor, setCakeFlavor] = useState<string>(CAKE_FLAVORS[0]);
  const [cakeFinish, setCakeFinish] = useState<string>(CAKE_FINISHES[0]);
  const [inscription, setInscription] = useState('');

  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    setTopic(initialTopic);
  }, [initialTopic]);

  const selectedSize =
    CAKE_SIZES.find((s) => s.id === cakeSizeId) ?? CAKE_SIZES[0];

  const isCakeNoticeShort = (() => {
    if (topic !== 'Custom Celebration Cake' || !eventDate) return false;
    const chosen = new Date(`${eventDate}T12:00:00`);
    const minDate = new Date();
    minDate.setHours(0, 0, 0, 0);
    minDate.setDate(minDate.getDate() + 2);
    return chosen < minDate;
  })();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!name.trim() || !emailPattern.test(email.trim())) {
      setError('Please enter your name and a valid email address.');
      return;
    }

    if (topic !== 'Custom Celebration Cake' && !message.trim()) {
      setError('Please include a brief message with your inquiry.');
      return;
    }

    if (topic === 'Custom Celebration Cake' && !eventDate) {
      setError(
        'Please select a preferred celebration date for your custom cake.'
      );
      return;
    }

    setError('');
    setIsSending(true);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          topic,
          eventDate,
          message: message.trim(),
          cakeConfig:
            topic === 'Custom Celebration Cake'
              ? {
                  sizeId: cakeSizeId,
                  flavor: cakeFlavor,
                  finish: cakeFinish,
                  inscription: inscription.trim(),
                }
              : undefined,
        }),
      });

      const data = (await response.json()) as {
        inquiry?: { id: string };
        error?: string;
      };

      if (!response.ok || !data.inquiry) {
        setError(data.error || 'Unable to submit inquiry right now.');
        return;
      }

      setSubmittedId(data.inquiry.id);
    } catch {
      setError('Network error while submitting your inquiry.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="bg-[#FAF6EF] py-10 sm:py-14 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#875039] mb-3">
            CONNECT WITH OUR BAKERS
          </p>
          <h1 className="font-serif text-[clamp(2.2rem,4vw,3.4rem)] font-semibold text-[#281810] leading-[1.1] mb-4">
            Visit &amp; Contact Us
          </h1>
          <p className="text-[15px] sm:text-base leading-[1.7] text-[#5A493D]">
            Stop by for your morning pastry, configure a bespoke celebration
            cake, or inquire about curated morning pastry boxes for gatherings.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column — Bakery Details & Photo */}
          <div className="lg:col-span-5 space-y-8">
            <div className="aspect-[4/3] overflow-hidden rounded-sm shadow-[0_12px_30px_rgba(40,24,16,0.08)] bg-[#EDE2D3]">
              <BakedImage
                src="/src/assets/images/cta_bakery_spread_1795693786732.jpg"
                alt="Warm sunlit interior counter of The Golden Crumb bakery with sourdough loaves and croissants"
                className="w-full h-full"
              />
            </div>

            <div className="bg-[#F4EDE2] p-7 rounded-sm border border-[#D8C7B3]/80 space-y-5">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-4 h-4 text-[#875039] mt-1 shrink-0" />
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#281810]">
                    Bakery Address
                  </h2>
                  <p className="text-sm text-[#5A493D] mt-0.5">
                    {settings.addressLine1}
                    <br />
                    {settings.addressLine2}
                  </p>
                  <a
                    href={BUSINESS_CONFIG.mapsDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-2 text-xs font-medium uppercase tracking-[0.14em] text-[#875039] hover:text-[#3B2419] underline underline-offset-4"
                  >
                    GET DIRECTIONS
                  </a>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D8C7B3]/70 flex items-start gap-3.5">
                <Clock className="w-4 h-4 text-[#875039] mt-1 shrink-0" />
                <div className="flex-1">
                  <h2 className="font-serif text-lg font-semibold text-[#281810] mb-2">
                    Opening Hours
                  </h2>
                  <dl className="space-y-1.5 text-sm">
                    {BUSINESS_CONFIG.hoursDetailed.map((row) => (
                      <div
                        key={row.days}
                        className="flex justify-between gap-4 text-[#5A493D]"
                      >
                        <dt>{row.days}</dt>
                        <dd className="font-medium text-[#281810] tabular-nums">
                          {row.hours}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D8C7B3]/70 space-y-2.5 text-sm">
                <a
                  href={`tel:${settings.phoneDisplay.replace(/[^+\d]/g, '')}`}
                  className="flex items-center gap-3 text-[#281810] hover:text-[#875039] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#875039] shrink-0" />
                  <span className="tabular-nums">{settings.phoneDisplay}</span>
                </a>
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-3 text-[#281810] hover:text-[#875039] transition-colors break-all"
                >
                  <Mail className="w-4 h-4 text-[#875039] shrink-0" />
                  <span>{settings.email}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column — Validated Inquiry & Interactive Custom Cake Builder */}
          <div className="lg:col-span-7 bg-[#F4EDE2] p-7 sm:p-10 rounded-sm border border-[#D8C7B3]/80">
            {submittedId ? (
              <div className="py-10 text-center max-w-md mx-auto space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#EDE2D3] text-[#875039] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#875039]">
                  Saved on Bakery Desk · Ref #{submittedId}
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#281810]">
                  Inquiry Received
                </h2>
                <p className="text-sm leading-[1.7] text-[#5A493D]">
                  Thank you, {name}. Our pastry desk has logged your{' '}
                  <strong>{topic}</strong> request
                  {topic === 'Custom Celebration Cake'
                    ? ` (${selectedSize.label} · ${cakeFlavor} · Estimated $${selectedSize.price})`
                    : ''}{' '}
                  and will reply to {email} within one business day.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedId(null);
                    setName('');
                    setEmail('');
                    setPhone('');
                    setEventDate('');
                    setInscription('');
                    setMessage('');
                  }}
                  className="mt-2 px-7 py-3 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                >
                  START ANOTHER INQUIRY
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="pb-4 border-b border-[#D8C7B3]">
                  <h2 className="font-serif text-2xl font-semibold text-[#281810]">
                    {topic === 'Custom Celebration Cake'
                      ? 'Custom Celebration Cake Builder'
                      : 'Send an Inquiry'}
                  </h2>
                  <p className="text-sm text-[#5A493D] mt-1">
                    Choose an inquiry type below. Custom cakes require at least
                    48 hours&rsquo; notice.
                  </p>
                </div>

                {/* Topic Selector */}
                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as ContactTopic)}
                    className="w-full h-11 px-3 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  >
                    <option value="Custom Celebration Cake">
                      Custom Celebration Cake
                    </option>
                    <option value="Morning Catering & Pastry Trays">
                      Morning Catering &amp; Pastry Trays
                    </option>
                    <option value="General Bakery Question">
                      General Bakery Question
                    </option>
                    <option value="Allergens & Ingredients">
                      Allergens &amp; Ingredients
                    </option>
                  </select>
                </div>

                {/* Interactive Custom Cake Configurator */}
                {topic === 'Custom Celebration Cake' && (
                  <div className="p-5 sm:p-6 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] space-y-5">
                    <div className="flex items-center justify-between gap-4 border-b border-[#D8C7B3]/70 pb-3">
                      <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#875039]">
                        <Cake className="w-4 h-4" />
                        <span>Configure Your Cake</span>
                      </span>
                      <span className="font-serif text-lg font-semibold text-[#281810] tabular-nums">
                        Est. ${selectedSize.price.toFixed(2)}
                      </span>
                    </div>

                    <div>
                      <span className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-2">
                        1. Select Cake Size &amp; Servings
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {CAKE_SIZES.map((size) => {
                          const active = size.id === cakeSizeId;
                          return (
                            <button
                              key={size.id}
                              type="button"
                              onClick={() => setCakeSizeId(size.id)}
                              className={`p-3 rounded-sm border text-left transition-colors ${
                                active
                                  ? 'bg-[#3B2419] border-[#3B2419] text-[#FAF6EF]'
                                  : 'bg-[#F4EDE2] border-[#D8C7B3] text-[#281810] hover:border-[#875039]'
                              }`}
                            >
                              <span className="block font-serif text-base font-semibold">
                                {size.label}
                              </span>
                              <span
                                className={`block text-[11px] mt-0.5 tabular-nums ${
                                  active ? 'text-[#EDE2D3]' : 'text-[#746357]'
                                }`}
                              >
                                {size.serves} · ${size.price}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="cake-flavor"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          2. Sponge &amp; Filling
                        </label>
                        <select
                          id="cake-flavor"
                          value={cakeFlavor}
                          onChange={(e) => setCakeFlavor(e.target.value)}
                          className="w-full h-11 px-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        >
                          {CAKE_FLAVORS.map((flavor) => (
                            <option key={flavor} value={flavor}>
                              {flavor}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="cake-finish"
                          className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                        >
                          3. Frosting Finish
                        </label>
                        <select
                          id="cake-finish"
                          value={cakeFinish}
                          onChange={(e) => setCakeFinish(e.target.value)}
                          className="w-full h-11 px-3 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                        >
                          {CAKE_FINISHES.map((finish) => (
                            <option key={finish} value={finish}>
                              {finish}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cake-inscription"
                        className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                      >
                        4. Cake Plaque / Inscription (Optional)
                      </label>
                      <input
                        id="cake-inscription"
                        type="text"
                        maxLength={45}
                        value={inscription}
                        onChange={(e) => setInscription(e.target.value)}
                        placeholder='e.g. "Happy Anniversary" or "Joyeux Anniversaire"'
                        className="w-full h-11 px-4 rounded-sm bg-[#F4EDE2] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Elena Vance"
                      className="w-full h-11 px-4 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena@example.com"
                      className="w-full h-11 px-4 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(503) 248-0192"
                      className="w-full h-11 px-4 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-date"
                      className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                    >
                      {topic === 'Custom Celebration Cake'
                        ? 'Celebration Pickup Date *'
                        : 'Requested Date (Optional)'}
                    </label>
                    <input
                      id="contact-date"
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full h-11 px-4 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                    />
                    {isCakeNoticeShort && (
                      <p className="text-[11px] text-[#875039] mt-1.5">
                        Note: This date is under 48 hours away—our pastry team
                        will confirm whether same-week capacity is open.
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs uppercase tracking-[0.12em] text-[#5A493D] mb-1.5"
                  >
                    {topic === 'Custom Celebration Cake'
                      ? 'Floral, Color, or Dietary Notes (Optional)'
                      : 'Message & Details *'}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      topic === 'Custom Celebration Cake'
                        ? 'Share any seasonal fruit preferences, floral accents, or allergy notes...'
                        : 'Tell us about your event size, pastry box count, or question...'
                    }
                    className="w-full p-4 rounded-sm bg-[#FAF6EF] border border-[#D8C7B3] text-sm text-[#281810] focus:outline-none focus:border-[#875039]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#875039]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSending}
                  className="px-8 py-3.5 rounded-full bg-[#875039] hover:bg-[#3B2419] disabled:opacity-60 text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.16em] transition-colors"
                >
                  {isSending
                    ? 'SAVING REQUEST...'
                    : topic === 'Custom Celebration Cake'
                      ? 'REQUEST CUSTOM CAKE QUOTE'
                      : 'SEND MESSAGE'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
