"use client";
import { useEffect, useRef, useState } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
  messagesToMarkdown,
} from "@/components/ai-elements/conversation";
import { Message, MessageAction, MessageActions, MessageContent } from "@/components/ai-elements/message";
import { PromptInput, PromptInputTextarea, PromptInputSubmit } from "@/components/ai-elements/prompt-input";
import { Tool, ToolHeader, ToolContent, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import { Suggestions, Suggestion } from "@/components/ai-elements/suggestion";
import { Attachments, type ImageAttachment } from "@/components/ai-elements/attachments";
import { ChainOfThought } from "@/components/ai-elements/chain-of-thought";
import { Reasoning } from "@/components/ai-elements/reasoning";
import { ProductCard } from "./product-card";
import type { Product } from "@/lib/products";

type ToolCall = {
  toolCallId: string;
  toolName: string;
  input?: unknown;
  output?: unknown;
  state: "running" | "output-available" | "error";
  errorText?: string;
};
type Msg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  attachments?: ImageAttachment[];
  toolCalls?: ToolCall[];
};

const PROMPTS = [
  "Find headphones under $100",
  "Show me accessories in stock",
  "Compare keyboard options",
  "What's in my cart?",
];
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_ATTACHMENTS = 3;
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const MAX_TOTAL_IMAGE_SIZE = 8 * 1024 * 1024;
const TOOL_TITLES: Record<string, string> = {
  search_products: "Searched the catalog",
  add_to_cart: "Updated your cart",
  remove_from_cart: "Updated your cart",
  get_cart: "Checked your cart",
  create_order: "Prepared your order",
  create_checkout: "Prepared checkout",
  get_order_status: "Checked your order",
};

export function MarketplaceChat({
  initialPrompt,
  compact = false,
  onClose,
}: {
  initialPrompt?: string;
  compact?: boolean;
  onClose?: () => void;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(initialPrompt ?? "");
  const [status, setStatus] = useState<"ready" | "streaming" | "error">("ready");
  const [errorMessage, setErrorMessage] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<ImageAttachment[]>([]);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showScroll, setShowScroll] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setShowScroll(distance > 120);
    };
    el.addEventListener("scroll", onScroll);
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || showScroll) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, showScroll]);

  async function send(text?: string) {
    const value = (text ?? input).trim();
    if ((!value && pendingAttachments.length === 0) || status === "streaming") return;
    const userMsg: Msg = {
      id: crypto.randomUUID(),
      role: "user",
      text: value,
      attachments: pendingAttachments,
    };
    const assistantId = crypto.randomUUID();
    const next = [...messages, userMsg];
    setMessages([...next, { id: assistantId, role: "assistant", text: "", toolCalls: [] }]);
    setInput("");
    setPendingAttachments([]);
    setErrorMessage("");
    setStatus("streaming");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.map(toApiMessage) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.detail ?? data?.error ?? "The assistant could not respond. Please try again.");
      }
      if (!res.body) throw new Error("no body");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        buf += dec.decode(chunk, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const ev = JSON.parse(data);
            if (ev.type === "text-delta") {
              setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, text: m.text + ev.delta } : m)));
            } else if (ev.type === "tool-call-start") {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== assistantId) return m;
                  const toolCalls = [...(m.toolCalls ?? [])];
                  const idx = toolCalls.findIndex((tool) => tool.toolCallId === ev.toolCallId);
                  const nextCall: ToolCall = {
                    toolCallId: ev.toolCallId,
                    toolName: ev.toolName,
                    state: "running",
                  };
                  if (idx >= 0) toolCalls[idx] = nextCall;
                  else toolCalls.push(nextCall);
                  return { ...m, toolCalls };
                }),
              );
            } else if (ev.type === "tool-output-available") {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== assistantId) return m;
                  const toolCalls = [...(m.toolCalls ?? [])];
                  const idx = toolCalls.findIndex((t) => t.toolCallId === ev.toolCallId);
                  const nextCall: ToolCall = {
                    toolCallId: ev.toolCallId,
                    toolName: ev.toolName,
                    input: ev.input,
                    output: ev.output,
                    state: "output-available",
                  };
                  if (idx >= 0) toolCalls[idx] = { ...toolCalls[idx], ...nextCall };
                  else toolCalls.push(nextCall);
                  return { ...m, toolCalls };
                })
              );
            }
          } catch {}
        }
      }
      setStatus("ready");
    } catch (error) {
      setStatus("error");
      const message =
        error instanceof Error ? error.message : "The assistant could not respond. Please try again.";
      setErrorMessage(message);
      setMessages((current) =>
        current.flatMap((item) => {
          if (item.id !== assistantId) return [item];
          const toolCalls = (item.toolCalls ?? []).map((tool) =>
            tool.state === "running"
              ? { ...tool, state: "error" as const, errorText: message }
              : tool,
          );
          if (!item.text && toolCalls.length === 0) return [];
          return [{ ...item, toolCalls }];
        }),
      );
    }
  }

  async function addAttachments(files: File[]) {
    if (files.length === 0) return;
    if (pendingAttachments.length + files.length > MAX_ATTACHMENTS) {
      setErrorMessage(`Attach up to ${MAX_ATTACHMENTS} images per message.`);
      return;
    }
    if (files.some((file) => !IMAGE_TYPES.has(file.type))) {
      setErrorMessage("Choose PNG, JPEG, WebP, or GIF images.");
      return;
    }
    if (files.some((file) => file.size > MAX_IMAGE_SIZE)) {
      setErrorMessage("Each image must be 4 MB or smaller.");
      return;
    }
    const currentSize = pendingAttachments.reduce((total, file) => total + file.size, 0);
    const selectedSize = files.reduce((total, file) => total + file.size, 0);
    if (currentSize + selectedSize > MAX_TOTAL_IMAGE_SIZE) {
      setErrorMessage("Keep the total image size under 8 MB per message.");
      return;
    }

    try {
      const newAttachments = await Promise.all(files.map(readImage));
      setPendingAttachments((current) => [...current, ...newAttachments]);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not read the selected image.",
      );
    }
  }

  async function copyMessage(msg: Msg) {
    const text = msg.text || "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((id) => (id === msg.id ? null : id)), 1500);
    } catch {}
  }

  function download() {
    const md = messagesToMarkdown(
      messages.map((m) => ({
        role: m.role,
        content: [
          m.text,
          ...(m.attachments ?? []).map((attachment) => `[Attached image: ${attachment.name}]`),
        ]
          .filter(Boolean)
          .join("\n\n"),
      })),
    );
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "marketplace-chat.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={`mx-auto flex min-h-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 ${compact ? "h-full w-full rounded-none border-0 shadow-none" : "h-[72vh] max-w-3xl"}`}>
      <div className={`flex shrink-0 items-center justify-between border-b border-zinc-200 dark:border-zinc-800 ${compact ? "px-4 py-3.5" : "px-4 py-2"}`}>
        <div className="flex min-w-0 items-center gap-3">
          {compact ? (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-zinc-950 text-lime-300 dark:bg-lime-300 dark:text-zinc-950" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
                <path strokeLinecap="round" d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
              </svg>
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-950 dark:text-white">AI shopping assistant</p>
            {compact ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Here to help you find the right fit
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ConversationDownload
            onClick={download}
            disabled={messages.length === 0}
            className="rounded-full px-2.5 py-1.5"
          />
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI shopping assistant"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
      <Conversation ref={scrollerRef} className="min-h-0">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState title="Shop with AI" description="Ask for products, comparisons, cart help, or checkout.">
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Shop with AI</p>
                  <p className="mt-1 text-sm text-zinc-500">Ask for products, comparisons, cart help, or checkout.</p>
                </div>
                <Suggestions className="justify-center">
                  {PROMPTS.map((p) => (
                    <Suggestion key={p} suggestion={p} onSelect={(v) => { const text = String(v); setInput(text); void send(text); }} />
                  ))}
                </Suggestions>
              </div>
            </ConversationEmptyState>
          ) : (
            messages.map((m) => (
              <Message key={m.id} from={m.role}>
                <MessageContent>
                  {m.text ? <div className="whitespace-pre-wrap">{m.text}</div> : null}
                  {m.attachments?.length ? (
                    <Attachments items={m.attachments} variant="message" />
                  ) : null}
                  {m.role === "assistant" && m.toolCalls?.length ? (
                    <ChainOfThought
                      steps={m.toolCalls.map((tool) => ({
                        id: tool.toolCallId,
                        title: TOOL_TITLES[tool.toolName] ?? "Completed a shopping action",
                        status:
                          tool.state === "running"
                            ? "running"
                            : tool.state === "error"
                              ? "error"
                              : "complete",
                      }))}
                    />
                  ) : null}
                  {m.role === "assistant" && !m.text && !m.toolCalls?.some((tool) => tool.state === "running") ? (
                    <Reasoning
                      active={status === "streaming"}
                      label="Putting together a helpful answer…"
                    />
                  ) : null}
                  {m.toolCalls?.map((tc) => {
                    const products = tc.toolName === "search_products" && Array.isArray(tc.output) ? (tc.output as Product[]) : null;
                    return (
                      <Tool key={tc.toolCallId}>
                        <ToolHeader title={TOOL_TITLES[tc.toolName] ?? tc.toolName} state={tc.state} />
                        <ToolContent>
                          {tc.state === "output-available" ? <ToolInput input={tc.input} /> : null}
                          <ToolOutput
                            errorText={tc.errorText}
                            output={
                              tc.toolName === "search_products" ? (
                                products && products.length > 0 ? (
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {products.map((p) => (
                                      <ProductCard key={p.id} product={p} />
                                    ))}
                                  </div>
                                ) : products ? (
                                  <p className="text-sm text-zinc-500">No matching products found.</p>
                                ) : (
                                  <p className="text-sm text-zinc-500">Searching…</p>
                                )
                              ) : tc.output !== undefined ? (
                                <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-zinc-700 dark:text-zinc-300">{safeJson(tc.output)}</pre>
                              ) : null
                            }
                          />
                        </ToolContent>
                      </Tool>
                    );
                  })}
                </MessageContent>
                {m.role === "assistant" && m.text ? (
                  <MessageActions>
                    <MessageAction
                      aria-label="Copy message"
                      onClick={() => void copyMessage(m)}
                      className="rounded-md px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      {copiedId === m.id ? "Copied" : "Copy"}
                    </MessageAction>
                  </MessageActions>
                ) : null}
              </Message>
            ))
          )}
        </ConversationContent>
        <ConversationScrollButton
          visible={showScroll}
          onClick={() => {
            const el = scrollerRef.current;
            if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
          }}
        />
      </Conversation>
      {errorMessage ? (
        <p role="alert" className="mx-3 mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          {errorMessage}
        </p>
      ) : null}
      <PromptInput onSubmit={() => void send()}>
        <Attachments
          items={pendingAttachments}
          onRemove={(id) =>
            setPendingAttachments((current) => current.filter((file) => file.id !== id))
          }
        />
        <div className="mt-2 flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="sr-only"
            aria-label="Choose images to attach"
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              void addAttachments(files);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach images"
            title="Attach images"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
            </svg>
          </button>
        <PromptInputTextarea
          aria-label="Message the AI shopping assistant"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about products, comparisons, or your cart…"
          className="min-h-11 flex-1 rounded-2xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950"
        />
          <PromptInputSubmit
            status={status}
            disabled={!input.trim() && pendingAttachments.length === 0}
            aria-label={status === "streaming" ? "Sending message" : "Send message"}
            className="h-11 w-11 rounded-full px-0 text-[0px]"
          >
            {status === "streaming" ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m-6 6 6-6 6 6" />
              </svg>
            )}
          </PromptInputSubmit>
        </div>
        <p className="mt-2 text-center text-[10px] text-zinc-400">
          Images are sent to the AI service for analysis · Enter to send
        </p>
      </PromptInput>
    </div>
  );
}

function toApiMessage(message: Msg) {
  if (message.role === "user" && message.attachments?.length) {
    return {
      role: message.role,
      content: [
        ...(message.text ? [{ type: "text", text: message.text }] : []),
        ...message.attachments.map((attachment) => ({
          type: "image_url",
          image_url: { url: attachment.dataUrl },
        })),
      ],
    };
  }
  return { role: message.role, content: message.text };
}

function readImage(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error(`Could not read ${file.name}.`));
        return;
      }
      resolve({
        id: crypto.randomUUID(),
        name: file.name,
        mimeType: file.type,
        size: file.size,
        dataUrl: reader.result,
      });
    });
    reader.addEventListener("error", () => {
      reject(new Error(`Could not read ${file.name}.`));
    });
    reader.readAsDataURL(file);
  });
}

function safeJson(value: unknown) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}
