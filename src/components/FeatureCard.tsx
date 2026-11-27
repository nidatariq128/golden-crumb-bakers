import { motion } from 'motion/react';
import { BakedImage } from './BakedImage';

interface FeatureCardProps {
  title: string;
  description: string;
  ctaLabel: string;
  image: string;
  imageAlt: string;
  index: number;
  onAction: () => void;
}

export function FeatureCard({
  title,
  description,
  ctaLabel,
  image,
  imageAlt,
  index,
  onAction,
}: FeatureCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="group bg-[#FAF6EF] rounded-sm overflow-hidden shadow-[0_8px_28px_rgba(40,24,16,0.06)] hover:shadow-[0_14px_36px_rgba(40,24,16,0.1)] transition-all duration-300 hover:-translate-y-1 flex flex-col"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EDE2D3]">
        <BakedImage
          src={image}
          alt={imageAlt}
          className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>

      <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between text-center">
        <div>
          <h3 className="font-serif text-[22px] sm:text-[24px] font-semibold text-[#281810] leading-snug mb-2.5">
            {title}
          </h3>
          <p className="text-[14.5px] leading-[1.62] text-[#5A493D] mb-5 max-w-[34ch] mx-auto">
            {description}
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#875039] hover:bg-[#3B2419] text-[#FAF6EF] text-[11px] font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875039]"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
