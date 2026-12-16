"use client";

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center px-6 py-16">
      <Alert className="max-w-lg border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30">
        <AlertTitle className="text-red-800 dark:text-red-300">Unable to load this page</AlertTitle>
        <AlertDescription className="text-red-700 dark:text-red-300">{error.message || "An unexpected error occurred."}</AlertDescription>
        <Button onClick={reset} className="mt-4" variant="outline">Try again</Button>
      </Alert>
    </main>
  );
}
