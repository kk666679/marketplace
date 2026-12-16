"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const SLIDES = [
  {
    id: "work",
    eyebrow: "The workspace edit",
    headline: "Make room for\nbetter work.",
    sub: "Thoughtful tech for the desk you actually want to sit at.",
    cta: { label: "Explore office", href: "/categories/office" },
    image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1800&q=85",
    imageAlt: "A considered workspace with a laptop and warm natural light",
    imagePosition: "object-[58%_50%]",
  },
  {
    id: "everyday",
    eyebrow: "Made for every day",
    headline: "Small upgrades.\nBetter routines.",
    sub: "Discover wearable tech that keeps up with the way you move.",
    cta: { label: "Shop wearables", href: "/categories/wearables" },
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1800&q=85",
    imageAlt: "A minimalist watch photographed in warm light",
    imagePosition: "object-[62%_50%]",
  },
  {
    id: "photography",
    eyebrow: "For the curious",
    headline: "See what\nmoves you.",
    sub: "Cameras and creative tools from sellers who know their craft.",
    cta: { label: "Shop photography", href: "/categories/photography" },
    image:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1800&q=85",
    imageAlt: "A camera ready for a day of exploring",
    imagePosition: "object-[58%_50%]",
  },
];

export function HeroCarousel() {
  const [active, setActive] = useState(0);
  const slide = SLIDES[active];

  function showSlide(index: number) {
    setActive((index + SLIDES.length) % SLIDES.length);
  }

  return (
    <section className="bg-[#f5f3ee] px-4 pb-8 pt-4 dark:bg-zinc-950 sm:px-6 sm:pb-12 sm:pt-6">
      <div
        aria-label="Featured collections"
        aria-roledescription="carousel"
        className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[1.75rem] bg-[#171a19] text-white shadow-[0_24px_70px_-38px_rgba(0,0,0,.65)] sm:rounded-[2rem]"
      >
        <div className="relative isolate flex min-h-[520px] items-end overflow-hidden sm:min-h-[560px] lg:min-h-[590px]">
          <Image
            key={slide.id}
            src={slide.image}
            alt={slide.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1400px) 100vw, 1400px"
            preload={active === 0}
            className={`-z-20 object-cover transition-opacity duration-500 ${slide.imagePosition}`}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(16,19,18,.97)_0%,rgba(16,19,18,.88)_38%,rgba(16,19,18,.30)_74%,rgba(16,19,18,.06)_100%)] max-sm:bg-[linear-gradient(0deg,rgba(16,19,18,.95)_0%,rgba(16,19,18,.75)_43%,rgba(16,19,18,.10)_100%)]"
          />

          <div
            key={`${slide.id}-copy`}
            aria-live="polite"
            className="max-w-2xl px-6 pb-24 pt-24 sm:px-10 sm:pb-24 lg:px-16 lg:pb-28"
          >
            <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/75">
              <span className="h-px w-7 bg-lime-300" />
              {slide.eyebrow}
            </p>
            <h1 className="whitespace-pre-line text-[2.8rem] font-medium leading-[.98] tracking-[-.055em] sm:text-6xl lg:text-[4.5rem]">
              {slide.headline}
            </h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/75 sm:text-base">
              {slide.sub}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={slide.cta.href}
                className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-lime-300 px-6 text-sm font-semibold text-zinc-950 transition-colors hover:bg-lime-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {slide.cta.label}
                <span aria-hidden="true">↗</span>
              </Link>
              <Link
                href="/products"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-6 text-sm font-medium text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Browse everything
              </Link>
            </div>
          </div>

          <div className="absolute bottom-6 left-6 flex items-center gap-2 sm:bottom-8 sm:left-10 lg:left-16">
            {SLIDES.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show ${item.eyebrow}`}
                aria-pressed={index === active}
                onClick={() => showSlide(index)}
                className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                  index === active ? "w-9 bg-lime-300" : "w-3 bg-white/45 hover:bg-white/75"
                }`}
              />
            ))}
            <span className="ml-2 text-xs tabular-nums text-white/60">
              0{active + 1} <span className="px-1 text-white/35">/</span> 0{SLIDES.length}
            </span>
          </div>

          <div className="absolute bottom-5 right-5 flex gap-2 sm:bottom-7 sm:right-8">
            <button
              type="button"
              onClick={() => showSlide(active - 1)}
              aria-label="Previous featured collection"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/15 text-white backdrop-blur transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span aria-hidden="true" className="text-xl leading-none">‹</span>
            </button>
            <button
              type="button"
              onClick={() => showSlide(active + 1)}
              aria-label="Next featured collection"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/15 text-white backdrop-blur transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span aria-hidden="true" className="text-xl leading-none">›</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
