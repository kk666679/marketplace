import { AnnouncementBar } from "@/components/announcement-bar";
import { HeroCarousel } from "@/components/hero-carousel";
import { CategoryGrid } from "@/components/category-grid";
import { SocialProofBar } from "@/components/social-proof-bar";
import { BestsellersRail } from "@/components/bestsellers-rail";
import { EmailCapture } from "@/components/email-capture";
import { AssistantLaunchButton } from "@/components/assistant-launch-button";
import { getSiteUrl } from "@/lib/site-url";

// Homepage JSON-LD — agent-readable store manifest
const siteUrl = getSiteUrl();
const homepageJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "AI Marketplace",
  url: siteUrl,
  description: "Thoughtful tech from independent sellers, with AI-powered product discovery.",
  potentialAction: {
    "@type": "SearchAction",
    target: `${siteUrl}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
  // Agent discovery endpoint — mirrors Shopify Agentic Storefront pattern
  sameAs: ["/.well-known/acp.json"],
};

export default function Home() {
  return (
    <>
      {/* Agent-readable structured data for the homepage */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homepageJsonLd) }}
      />

      {/* ① Announcement bar — rotating incentive messages */}
      <AnnouncementBar />

      <main>
        {/* Featured collections */}
        <HeroCarousel />

        <CategoryGrid />

        <SocialProofBar />

        <BestsellersRail />

        <section className="bg-white px-4 py-12 dark:bg-zinc-900 sm:px-6 sm:py-16">
          <div className="mx-auto grid max-w-[1400px] gap-4 md:grid-cols-[1.2fr_.8fr]">
            <div className="flex min-h-[300px] flex-col items-start justify-between rounded-3xl bg-[#e7eddf] p-7 sm:p-10 dark:bg-zinc-800">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-300">
                The thoughtful marketplace
              </p>
              <div className="mt-10 max-w-xl">
                <h2 className="text-3xl font-medium leading-tight tracking-[-.04em] text-zinc-950 dark:text-white sm:text-4xl">
                  Good finds should feel easy to find.
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-6 text-zinc-600 dark:text-zinc-300">
                  Shop distinctive tech from independent sellers, or tell our AI assistant what you need and let it narrow the search.
                </p>
              </div>
              <AssistantLaunchButton className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200">
                Get a recommendation <span aria-hidden="true">↗</span>
              </AssistantLaunchButton>
            </div>
            <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-zinc-950 p-7 text-white sm:p-10">
              <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_90%_10%,rgba(190,242,100,.22),transparent_48%)]" />
              <p className="relative text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
                Shopping, made more personal
              </p>
              <div className="relative mt-10">
                <div aria-hidden="true" className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300 text-lg font-semibold text-zinc-950">
                  ✳
                </div>
                <h2 className="max-w-sm text-2xl font-medium leading-tight tracking-[-.035em] sm:text-3xl">
                  Tell us what matters. We&apos;ll help you compare.
                </h2>
                <AssistantLaunchButton className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-lime-300 transition-colors hover:text-lime-200">
                  Meet your AI shopping assistant <span aria-hidden="true">→</span>
                </AssistantLaunchButton>
              </div>
            </div>
          </div>
        </section>

        <EmailCapture />
      </main>
    </>
  );
}
