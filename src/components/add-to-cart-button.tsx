"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

export function AddToCartButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const handleClick = () => {
    setError(null);
    setOk(false);
    startTransition(async () => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      });
      if (!res.ok) {
        let msg = "Failed to add item";
        try {
          const j = await res.json();
          if (j?.detail) msg = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
          else if (j?.error) msg = j.error;
        } catch {}
        setError(msg);
      } else {
        setOk(true);
        window.dispatchEvent(new Event("marketplace:cart-updated"));
        setTimeout(() => setOk(false), 2200);
      }
    });
  };

  return (
    <div>
      <Button
        onClick={handleClick}
        disabled={disabled || isPending}
        className={ok ? "w-full bg-emerald-500 text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-white" : "w-full"}
        variant={disabled ? "secondary" : "default"}
      >
        {isPending ? "Adding…" : ok ? "Added" : disabled ? "Out of stock" : "Add to cart"}
      </Button>
      {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
    </div>
  );
}
