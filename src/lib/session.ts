"use client";

import { useSyncExternalStore } from "react";
import type { Citizen } from "./types";

const KEY = "ers.citizen.v1";
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: Citizen | null = null;

function read(): Citizen | null {
  const raw = typeof window === "undefined" ? null : window.localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw ? (JSON.parse(raw) as Citizen) : null;
  } catch {
    cachedValue = null;
  }
  return cachedValue;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveCitizen(c: Citizen) {
  window.localStorage.setItem(KEY, JSON.stringify(c));
  listeners.forEach((l) => l());
}

export function clearCitizen() {
  window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

/** Returns undefined during server render / before hydration, then the session or null. */
export function useCitizen(): Citizen | null | undefined {
  return useSyncExternalStore(
    subscribe,
    read,
    () => undefined,
  );
}
