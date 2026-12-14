"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "@/components/ui/sonner";

const QUERY = "(min-width: 640px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// top-center on phones (clear of the browser bar and thumb), top-right from sm up.
export function AppToaster() {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
  return <Toaster richColors position={wide ? "top-right" : "top-center"} />;
}
