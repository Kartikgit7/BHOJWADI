import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { HeroSlide } from '../types';
import { resolveAssetUrl } from '../lib/api';

interface HeroCarouselProps {
  slides: HeroSlide[];
}

export function HeroCarousel({ slides }: HeroCarouselProps) {
  const activeSlides = slides.filter((s) => s.isActive !== false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeSlides.length <= 1 || paused) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % activeSlides.length);
    }, 5200);
    return () => clearInterval(t);
  }, [activeSlides.length, paused]);

  if (activeSlides.length === 0) return null;
  const safeIdx = index % activeSlides.length;
  const slide = activeSlides[safeIdx];

  const prev = () => setIndex((i) => (i - 1 + activeSlides.length) % activeSlides.length);
  const next = () => setIndex((i) => (i + 1) % activeSlides.length);

  return (
    <section
      className="relative rounded-xl overflow-hidden shadow-card border border-black/5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="grid grid-cols-1 lg:grid-cols-12 min-h-[300px] md:min-h-[350px] transition-colors duration-500"
        style={{ backgroundColor: slide.bgColor || '#2A1D18' }}
      >
        {/* Left copy */}
        <div className="lg:col-span-6 p-6 md:p-10 lg:p-12 flex flex-col justify-center text-white relative z-10">
          {slide.badge && (
            <span
              className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide mb-3.5 text-heritage-950"
              style={{ backgroundColor: slide.accentColor || '#D98218' }}
            >
              {slide.badge}
            </span>
          )}
          <h1 className="font-display font-extrabold text-[26px] sm:text-[32px] md:text-[40px] leading-[1.12] tracking-tight">
            {slide.title}
          </h1>
          <p className="text-sm md:text-[15px] text-white/85 leading-relaxed mt-3 max-w-xl">
            {slide.subtitle}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              to={slide.ctaLink || '/catalog'}
              className="px-6 py-2.5 btn-themed bg-white text-heritage-950 hover:bg-white/90 text-sm font-extrabold shadow-sm transition"
            >
              {slide.ctaText || 'Shop Now'}
            </Link>
            {slide.secondaryCtaText && (
              <Link
                to={slide.secondaryCtaLink || '/catalog'}
                className="px-5 py-2.5 btn-themed bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold transition"
              >
                {slide.secondaryCtaText}
              </Link>
            )}
          </div>
        </div>

        {/* Right visual */}
        <div className="lg:col-span-6 relative min-h-[220px] lg:min-h-full overflow-hidden">
          <img
            src={resolveAssetUrl(slide.imageUrl || '/images/image_8.png')}
            alt={slide.title}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent lg:block hidden"
          />
        </div>
      </div>

      {/* Carousel Arrows */}
      {activeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous banner"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-14 rounded-md bg-white/90 hover:bg-white text-ink flex items-center justify-center shadow-md transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next banner"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-14 rounded-md bg-white/90 hover:bg-white text-ink flex items-center justify-center shadow-md transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/30 px-2.5 py-1.5 rounded-full backdrop-blur-sm">
            {activeSlides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
