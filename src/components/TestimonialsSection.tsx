import { motion } from 'motion/react';
import { Quote, Star } from 'lucide-react';
import { useSalon } from '../context/SalonContext';

export function TestimonialsSection() {
  const { testimonials } = useSalon();
  const hasAnyDemo = testimonials.some((t) => t.isDemo);

  return (
    <section
      id="testimonials"
      className="relative py-16 sm:py-24 lg:py-32 bg-[#FCE1E8] border-t border-[#F5A2BC]/45 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-1/4 h-[360px] w-[360px] rounded-full blur-[130px] opacity-65"
        style={{ background: 'radial-gradient(circle, #FFF7F4 0%, transparent 72%)' }}
      />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-8 mb-9 sm:mb-14">
          <div className="max-w-2xl">
            <p className="font-subheading text-xs font-bold tracking-[0.2em] uppercase text-[#E83E75] mb-2.5 sm:mb-3.5">
              05. Client Impressions
            </p>
            <h2 className="heading-extrabold text-[clamp(2rem,8.5vw,3.5rem)] leading-[1.06] text-[#391725]">
              Words of{' '}
              <span className="noor-gradient-text">Appreciation</span>
            </h2>
          </div>

          {hasAnyDemo && (
            <p className="max-w-md text-xs sm:text-[13px] leading-[1.68] text-[#5C3847] border-b border-[#E9BFA2] pb-2">
              Entries labeled{' '}
              <span className="font-subheading font-bold text-[#391725]">
                Demo Content
              </span>{' '}
              are illustrative placeholder reviews. Replace or publish verified client
              reviews anytime in the Admin Studio.
            </p>
          )}
        </div>

        {testimonials.length === 0 ? (
          <div className="noor-glass rounded-xl p-12 text-center">
            <p className="font-display text-2xl font-bold text-[#391725] mb-2">
              Client reviews coming soon
            </p>
            <p className="text-sm text-[#5C3847]">
              New testimonials published in the Admin Studio will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {testimonials.map((review, idx) => (
              <motion.blockquote
                key={review.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="noor-glass noor-glass-hover rounded-xl p-5 sm:p-9 flex flex-col justify-between gap-5 sm:gap-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4 sm:mb-5">
                    <div className="flex items-center gap-3">
                      <span className="noor-icon-squircle h-10 w-10 inline-flex items-center justify-center text-[#E83E75] shrink-0">
                        <Quote className="h-4 w-4" />
                      </span>
                      <div
                        className="flex items-center gap-1"
                        aria-label={`Rated ${review.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, starIdx) => (
                          <Star
                            key={starIdx}
                            className={`h-3.5 w-3.5 ${
                              starIdx < review.rating
                                ? 'fill-[#F16B55] text-[#F16B55]'
                                : 'text-[#E9BFA2]'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 font-subheading text-xs font-bold text-[#5C3847] tabular-nums">
                          {review.rating}.0 / 5
                        </span>
                      </div>
                    </div>

                    {review.isDemo && (
                      <span className="font-subheading text-[11px] font-bold tracking-[0.12em] uppercase text-[#E83E75]">
                        Demo Content
                      </span>
                    )}
                  </div>

                  <p className="text-[16px] sm:text-[17px] leading-[1.72] text-[#391725]">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>

                <footer className="pt-5 border-t border-[#F5A2BC]/45 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <cite className="not-italic font-subheading text-sm font-bold text-[#391725]">
                    {review.clientName}
                  </cite>
                  <span className="font-subheading font-semibold text-[#825A6A]">
                    {review.serviceName}
                  </span>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
