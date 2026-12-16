import { ListingSkeleton } from "@/components/product-listing";

export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl p-6">
      <ListingSkeleton />
    </main>
  );
}
