import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FULL_SLOTS, type PlanId, type PlanSlots } from './plans';

// Same deployed Apps Script endpoint used by lead and screenshot submissions.
export const SHEET_URL = 'https://script.google.com/macros/s/AKfycbyNdvIiiSQWSB_qoFsvaV_zDAUxqhgshs0SGKnh0mGOn2wFGkYXcTKExXx5rLmx160W9w/exec'; // Requires full screenshot-capable Code.gs deployment.

type SlotReply = { plans?: Partial<Record<PlanId, number>>; status?: 'saved' | 'error' | 'pending'; message?: string };
type SlotContextValue = {
  slots: PlanSlots;
  isLive: boolean;
  refresh: () => Promise<void>;
  setConfirmedSlots: (plans: PlanSlots) => void;
};

const SlotsContext = createContext<SlotContextValue | null>(null);

function requestStatus(params: Record<string, string>): Promise<SlotReply> {
  if (!SHEET_URL) return Promise.reject(new Error('Slot service is temporarily unavailable'));
  return new Promise((resolve, reject) => {
    // Apps Script JSONP avoids CORS while exposing ONLY the public per-plan counts
    // and an opaque receipt status; names, phones and images are never returned.
    const key = '__dsSlots_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    const callbacks = window as unknown as Record<string, ((response: SlotReply) => void) | undefined>;
    const script = document.createElement('script');
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('Slots service timed out'));
    }, 6500);
    const cleanup = () => {
      window.clearTimeout(timeout);
      script.remove();
      delete callbacks[key];
    };
    callbacks[key] = (response: SlotReply) => {
      cleanup();
      resolve(response);
    };
    script.onerror = () => {
      cleanup();
      reject(new Error('Slots service unavailable'));
    };
    const url = new URL(SHEET_URL);
    Object.entries({ ...params, callback: key, _: String(Date.now()) }).forEach(([k, v]) => url.searchParams.set(k, v));
    script.src = url.toString();
    document.head.appendChild(script);
  });
}

function validCount(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === 'number' && value >= 0;
}

function toPlanSlots(value: SlotReply['plans']): PlanSlots | null {
  if (!value || !validCount(value.monthly) || !validCount(value.six) || !validCount(value.year)) return null;
  return { monthly: value.monthly, six: value.six, year: value.year };
}

/** Polls the backend until the uploaded screenshot is saved; resolves with the fresh per-plan counts (or null if the backend has not been updated). */
export async function waitForScreenshotReceipt(id: string): Promise<PlanSlots | null> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const response = await requestStatus({ action: 'upload-status', id });
    if (response.status === 'error') throw new Error(response.message || 'Upload not saved');
    const plans = toPlanSlots(response.plans);
    // A saved receipt without per-plan counts means an older Apps Script version is still
    // deployed. The upload itself succeeded, so let the customer continue to Telegram.
    if (response.status === 'saved') return plans;
    await new Promise<void>(resolve => window.setTimeout(resolve, 1200));
  }
  throw new Error('Upload confirmation timed out. Please contact support on Telegram.');
}

const STORED_SLOTS_KEY = 'ds_last_known_plan_slots_v2';

function lastKnownSlots(): PlanSlots {
  try {
    const saved = localStorage.getItem(STORED_SLOTS_KEY);
    if (saved) {
      const parsed = toPlanSlots(JSON.parse(saved));
      if (parsed) return parsed;
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }
  return FULL_SLOTS;
}

function rememberSlots(slots: PlanSlots) {
  try { localStorage.setItem(STORED_SLOTS_KEY, JSON.stringify(slots)); }
  catch { /* Cache is optional; the server remains authoritative. */ }
}

export function SlotsProvider({ children }: { children: React.ReactNode }) {
  // Show the last confirmed counts, or the full monthly quotas before the first server reply.
  const [slots, setSlots] = useState<PlanSlots>(lastKnownSlots);
  const [isLive, setIsLive] = useState(false);
  const requestVersion = useRef(0);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;
    try {
      const response = await requestStatus({ action: 'slots' });
      const plans = toPlanSlots(response.plans);
      if (!plans) throw new Error('Invalid slots response');
      if (version !== requestVersion.current) return;
      setSlots(plans);
      rememberSlots(plans);
      setIsLive(true);
    } catch {
      if (version !== requestVersion.current) return;
      // Keep showing the last known counts if the service is temporarily offline.
      setIsLive(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 30000);
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const setConfirmedSlots = useCallback((plans: PlanSlots) => {
    // Invalidate earlier status requests that might return a stale count.
    requestVersion.current++;
    setSlots(plans);
    rememberSlots(plans);
    setIsLive(true);
  }, []);

  return <SlotsContext.Provider value={{ slots, isLive, refresh, setConfirmedSlots }}>{children}</SlotsContext.Provider>;
}

export function useSlots(): SlotContextValue {
  const value = useContext(SlotsContext);
  if (!value) throw new Error('useSlots must be used inside SlotsProvider');
  return value;
}
