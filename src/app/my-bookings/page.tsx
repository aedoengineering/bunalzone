"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Booking,
  listMyBookings,
  hourLabel,
  getOrCreateClientId,
} from "@/lib/booking";

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const clientId = getOrCreateClientId();
      const list = await listMyBookings(clientId);
      setBookings(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
        <div>
          <p className="text-sm text-[var(--brand)] font-semibold uppercase tracking-wider mb-2">
            Your reservations
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
            My bookings
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-2">
            Bookings made on this device.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={refresh} className="btn-secondary !py-2 !px-4 text-sm">
            Refresh
          </button>
          <Link href="/book" className="btn-primary">
            Book another →
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 card animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-4xl mb-3">🏓</div>
          <h2 className="font-semibold text-lg mb-1">No bookings yet</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            Lock in your first court — takes about 90 seconds.
          </p>
          <Link href="/book" className="btn-primary">
            Book a court
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {bookings.map((b) => (
            <BookingCard key={b.id} b={b} />
          ))}
        </div>
      )}
    </div>
  );
}

function statusInfo(status: Booking["status"]): {
  label: string;
  cls: string;
  hint: string;
} {
  switch (status) {
    case "Confirmed":
      return {
        label: "Confirmed",
        cls: "badge-confirmed",
        hint: "Show your pass key at the desk on play day.",
      };
    case "AwaitingVerification":
      return {
        label: "Awaiting verification",
        cls: "badge-pending",
        hint: "We're verifying your GCash payment. Pass key arrives once approved.",
      };
    case "Rejected":
      return {
        label: "Rejected",
        cls: "badge-cancelled",
        hint: "Payment couldn't be verified. Reach out if you think this is wrong.",
      };
    case "Cancelled":
      return { label: "Cancelled", cls: "badge-cancelled", hint: "" };
    case "Expired":
      return { label: "Expired", cls: "badge-cancelled", hint: "" };
    default:
      return { label: status, cls: "badge-pending", hint: "" };
  }
}

function BookingCard({ b }: { b: Booking }) {
  const start = b.hours.length ? Math.min(...b.hours) : 0;
  const end = b.hours.length ? Math.max(...b.hours) + 1 : 0;
  const info = statusInfo(b.status);

  return (
    <div className="card p-5">
      <div className="flex flex-wrap justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold">{b.courtName}</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            {new Date(b.date).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
            · {hourLabel(start)} – {hourLabel(end)}
          </p>
          {b.customerName && (
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {b.customerName}
              {b.customerPhone ? ` · ${b.customerPhone}` : ""}
            </p>
          )}
        </div>
        <span className={`badge ${info.cls}`}>{info.label}</span>
      </div>

      {b.status === "Confirmed" && b.passKey && (
        <div className="bg-[var(--bg)] border-2 border-[var(--brand)] rounded-xl p-5 my-3 text-center">
          <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-[3px] mb-2">
            Your pass key
          </div>
          <div className="font-mono font-bold text-3xl sm:text-4xl tracking-[6px] text-[var(--brand)]">
            {b.passKey}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2">
            Show at the desk on play day
          </div>
        </div>
      )}

      {info.hint && (
        <p className="text-xs text-[var(--text-muted)] my-2">{info.hint}</p>
      )}

      {b.status === "Rejected" && b.rejectionReason && (
        <p className="text-xs text-[var(--danger)] my-2">
          Reason: {b.rejectionReason}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
        <div className="text-sm">
          <span className="text-[var(--text-muted)]">Total: </span>
          <span className="font-semibold">₱{b.amount.toLocaleString()}</span>
          <span className="text-[var(--text-muted)] ml-3">
            {b.hours.length} hr{b.hours.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>
    </div>
  );
}
