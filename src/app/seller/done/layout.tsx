import { ReactNode } from "react";

// Opt out of the seller dashboard layout for this standalone page
export default function SellerDoneLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
