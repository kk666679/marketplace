import type { Metadata } from "next";
import { MagicLinkVerifier } from "./verifier";

export const metadata: Metadata = {
  title: "Verify your sign-in | AI Marketplace",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function VerifyMagicLinkPage() {
  return <MagicLinkVerifier />;
}
