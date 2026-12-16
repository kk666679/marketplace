import { Suspense } from "react";
import type { Metadata } from "next";
import { MarketplaceChat } from "@/components/marketplace-chat";

export const metadata: Metadata = {
  title: "Assistant | AI Marketplace",
  description: "Find, compare, and buy products with AI assistance.",
};

async function AssistantContent({ searchParams }: { searchParams: Promise<{ prompt?: string; productId?: string }> }) {
  const sp = await searchParams;
  const prompt = sp.prompt ?? (sp.productId ? `Tell me more about product ${sp.productId}` : undefined);
  return <MarketplaceChat initialPrompt={prompt} />;
}

export default function AssistantPage({ searchParams }: { searchParams: Promise<{ prompt?: string; productId?: string }> }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">AI Assistant</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Find the right product faster</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Search, compare, add to cart, and check out through conversation.</p>
      </div>
      <Suspense fallback={<div className="h-[72vh] animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
        <AssistantContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
