import { useEffect } from 'react';
import { X } from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/business';

interface LegalModalProps {
  docType: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export function LegalModal({ docType, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!docType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docType, onClose]);

  if (!docType) return null;

  const isPrivacy = docType === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#281810]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FAF6EF] text-[#281810] rounded-sm shadow-2xl border border-[#D8C7B3] p-7 sm:p-8"
      >
        <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#D8C7B3]">
          <h2 id="legal-modal-title" className="font-serif text-2xl font-semibold">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-full border border-[#D8C7B3] flex items-center justify-center hover:bg-[#EDE2D3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm leading-[1.7] text-[#5A493D]">
          {isPrivacy ? (
            <>
              <p>
                {BUSINESS_CONFIG.brandName} respects your privacy. Details
                submitted through our newsletter, contact inquiry, or pickup
                order inquiry forms are used solely to respond to your bakery
                request.
              </p>
              <p>
                This sample storefront operates locally in your browser without
                collecting payment card data. When connected to your bakery’s
                live backend, replace this policy with your business legal text.
              </p>
            </>
          ) : (
            <>
              <p>
                All artisan loaves, viennoiserie, and bespoke cakes are baked in
                small batches using wheat, dairy, eggs, and tree nuts in our
                shared kitchen.
              </p>
              <p>
                Custom cake inquiries require at least 48 hours’ notice and are
                confirmed directly by our bakery desk before final preparation.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-xs font-medium uppercase tracking-[0.14em] transition-colors"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
