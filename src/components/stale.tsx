"use client";

import { useSyncExternalStore } from "react";

import { isStale, READ_ON } from "@/lib/rules";

const never = () => () => {};

/** Says so when the rules have gone unread for too long. Nothing is shown until the page is in a browser. */
export function Stale() {
  const stale = useSyncExternalStore(
    never,
    () => isStale(Date.now()),
    () => false,
  );
  if (!stale) return null;
  return (
    <p className="stale" role="note">
      These rates were last checked on {READ_ON}, and some may have changed since. Check the result against a
      recent payslip or the Kenya Revenue Authority.
    </p>
  );
}
