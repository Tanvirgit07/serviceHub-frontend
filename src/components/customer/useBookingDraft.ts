"use client";

import { useCallback, useEffect, useState } from "react";
import { BookingDraft, emptyDraft } from "@/data/customerData";

const KEY = "servicehub_booking_draft_v1";

function read(): BookingDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as BookingDraft) : null;
  } catch {
    return null;
  }
}

/**
 * Persists the in-progress booking in sessionStorage so the customer does not
 * lose their selection when they are sent to sign in and come back.
 */
export function useBookingDraft(serviceId?: string) {
  const [draft, setDraft] = useState<BookingDraft>(emptyDraft(serviceId));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = read();
    if (saved && (!serviceId || saved.serviceId === serviceId)) {
      setDraft(saved);
    } else if (serviceId) {
      setDraft(emptyDraft(serviceId));
    }
    setHydrated(true);
  }, [serviceId]);

  const update = useCallback((patch: Partial<BookingDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        sessionStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setDraft(emptyDraft());
  }, []);

  return { draft, update, reset, hydrated };
}
