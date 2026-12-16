"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MarketplaceChat } from "@/components/marketplace-chat";

export function AssistantWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState<string>();
  const [chatSession, setChatSession] = useState(0);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  }, []);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const { prompt } = (event as CustomEvent<{ prompt?: string }>).detail ?? {};
      if (prompt?.trim()) {
        setInitialPrompt(prompt);
        setChatSession((session) => session + 1);
      }
      setOpen(true);
    };
    window.addEventListener("marketplace:assistant-open", handleOpen);
    return () => window.removeEventListener("marketplace:assistant-open", handleOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close, open]);

  if (pathname === "/assistant") return null;

  return (
    <>
      <section
        ref={panelRef}
        id="assistant-widget-panel"
        role="dialog"
        aria-label="AI shopping assistant"
        aria-modal="false"
        tabIndex={-1}
        hidden={!open}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-3 z-[60] flex h-[min(640px,calc(100dvh-7rem))] w-[min(420px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[1.75rem] border border-zinc-200/80 bg-white shadow-2xl shadow-zinc-950/20 outline-none animate-fade-up sm:bottom-24 sm:right-6 sm:h-[min(640px,calc(100dvh-8rem))] dark:border-white/10 dark:bg-zinc-950"
      >
        <MarketplaceChat
          key={chatSession}
          initialPrompt={initialPrompt}
          compact
          onClose={close}
        />
      </section>

      <button
        ref={launcherRef}
        type="button"
        aria-label="Open AI shopping assistant"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="assistant-widget-panel"
        onClick={() => setOpen(true)}
        hidden={open}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-4 z-[60] inline-flex min-h-14 items-center gap-3 rounded-full border border-white/10 bg-zinc-950 py-2 pl-2.5 pr-5 text-left text-white shadow-xl shadow-zinc-950/20 transition duration-200 hover:-translate-y-0.5 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-400 motion-reduce:transform-none sm:bottom-6 sm:right-6 dark:bg-lime-300 dark:text-zinc-950 dark:hover:bg-lime-200"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime-300 text-zinc-950 dark:bg-zinc-950 dark:text-lime-300">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
            <path strokeLinecap="round" d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
          </svg>
        </span>
        <span>
          <span className="block text-sm font-semibold">Ask AI</span>
          <span className="block text-[11px] text-white/65 dark:text-zinc-800">Find your next favorite</span>
        </span>
        <svg viewBox="0 0 20 20" className="ml-1 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m7 4 6 6-6 6" />
        </svg>
      </button>
    </>
  );
}
