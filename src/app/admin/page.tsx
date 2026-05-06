"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PendingPayment,
  adminApprove,
  adminListPending,
  adminLookup,
  adminReject,
  hourLabel,
} from "@/lib/booking";

const TOKEN_KEY = "bz_admin_token";

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected">(
    "pending",
  );
  const [items, setItems] = useState<PendingPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Pass key lookup
  const [lookupKey, setLookupKey] = useState("");
  const [lookupResult, setLookupResult] = useState<Awaited<
    ReturnType<typeof adminLookup>
  > | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

  useEffect(() => {
    setToken(localStorage.getItem(TOKEN_KEY) || "");
  }, []);

  const refresh = useCallback(async () => {
    if (!token) {
      setError("Paste your admin token first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      const list = await adminListPending(token, filter);
      setItems(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  const onApprove = async (p: PendingPayment) => {
    if (!confirm(`Approve payment from ${p.customerName}?`)) return;
    setBusyId(p.id);
    try {
      const { passKey } = await adminApprove(token, p.bookingId);
      setMsg(`Approved! Pass key: ${passKey}`);
      await refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Approve failed");
    } finally {
      setBusyId(null);
    }
  };

  const onReject = async (p: PendingPayment) => {
    const reason = prompt("Rejection reason (optional):") || "";
    if (!confirm(`Reject and free up slots for ${p.customerName}?`)) return;
    setBusyId(p.id);
    try {
      await adminReject(token, p.bookingId, reason);
      setMsg(`Rejected. Slots freed.`);
      await refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Reject failed");
    } finally {
      setBusyId(null);
    }
  };

  const onLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupResult(null);
    setLookupBusy(true);
    try {
      const r = await adminLookup(token, lookupKey.trim().toUpperCase());
      setLookupResult(r);
    } catch (err) {
      setLookupResult({ found: false });
      setMsg(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLookupBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-sm text-[var(--brand)] font-semibold uppercase tracking-wider mb-2">
          Bunal Zone admin
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
          Payment verification
        </h1>
      </div>

      {/* Token */}
      <div className="card p-5 mb-6">
        <label className="block text-xs text-[var(--text-secondary)] mb-2 font-medium">
          Admin token (set as ADMIN_TOKEN in functions/.env)
        </label>
        <div className="flex gap-2">
          <input
            type="password"
            className="input flex-1"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="paste token"
          />
          <button onClick={refresh} className="btn-primary !py-2 !px-4 text-sm">
            Refresh
          </button>
        </div>
        {error && (
          <div className="mt-3 text-sm text-[var(--danger)]">{error}</div>
        )}
      </div>

      {msg && (
        <div className="card p-4 mb-6 text-sm flex justify-between items-center">
          <span>{msg}</span>
          <button
            onClick={() => setMsg(null)}
            className="text-[var(--text-muted)] hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Pass key lookup */}
      <div className="card p-5 mb-8">
        <h2 className="font-semibold mb-3">Lookup by pass key</h2>
        <form onSubmit={onLookup} className="flex gap-2">
          <input
            className="input flex-1 font-mono uppercase"
            value={lookupKey}
            onChange={(e) => setLookupKey(e.target.value)}
            placeholder="BZ-XXXXX"
            maxLength={8}
          />
          <button
            type="submit"
            disabled={lookupBusy || !token}
            className="btn-secondary !py-2 !px-4 text-sm"
          >
            {lookupBusy ? "…" : "Lookup"}
          </button>
        </form>
        {lookupResult && (
          <div className="mt-4 bg-[var(--surface-alt)] rounded-xl p-4 text-sm">
            {lookupResult.found ? (
              <>
                <div className="font-semibold text-[var(--accent)] mb-2">
                  ✓ Found
                </div>
                <div>
                  <b>{lookupResult.customerName}</b> ·{" "}
                  {lookupResult.customerPhone}
                </div>
                <div className="text-[var(--text-secondary)]">
                  {lookupResult.courtName} · {lookupResult.date} ·{" "}
                  {(lookupResult.hours || []).map(hourLabel).join(", ")}
                </div>
                <div className="text-[var(--text-muted)] text-xs mt-1">
                  Status: {lookupResult.status} · ₱
                  {(lookupResult.amount || 0).toLocaleString()}
                </div>
              </>
            ) : (
              <div className="text-[var(--danger)]">
                Pass key not found.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4">
        {(["pending", "approved", "rejected"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              filter === s
                ? "bg-[var(--surface)] text-white border border-[var(--border)]"
                : "text-[var(--text-secondary)] hover:text-white"
            }`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 card animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-[var(--text-muted)]">
          No {filter} payments.
        </div>
      ) : (
        <div className="grid gap-4">
          {items.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="grid md:grid-cols-[200px_1fr] gap-5">
                <div>
                  {p.screenshotUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={p.screenshotUrl}
                      alt="proof"
                      className="rounded-lg w-full max-h-64 object-cover bg-[var(--surface-alt)] cursor-zoom-in"
                      onClick={() => window.open(p.screenshotUrl, "_blank")}
                    />
                  ) : (
                    <div className="rounded-lg w-full h-40 bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text-muted)] text-xs">
                      No screenshot
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap justify-between gap-2 mb-2">
                    <h3 className="font-semibold">{p.customerName}</h3>
                    <span className="text-sm font-semibold text-[var(--brand)]">
                      ₱{p.amount.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm text-[var(--text-secondary)] space-y-0.5">
                    <div>📞 {p.customerPhone}</div>
                    {p.customerEmail && <div>✉️ {p.customerEmail}</div>}
                    <div>
                      🏟 {p.courtName} · {p.date} ·{" "}
                      {(p.hours || []).map(hourLabel).join(", ")}
                    </div>
                    <div>
                      💳 {p.channel?.toUpperCase()} · Ref{" "}
                      <code className="text-xs">{p.referenceNumber}</code>
                    </div>
                    {p.senderName && <div>Sender: {p.senderName}</div>}
                  </div>
                  {filter === "pending" && (
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => onApprove(p)}
                        disabled={busyId === p.id}
                        className="btn-primary !py-2 !px-4 text-sm"
                      >
                        {busyId === p.id ? "…" : "Approve & issue pass key"}
                      </button>
                      <button
                        onClick={() => onReject(p)}
                        disabled={busyId === p.id}
                        className="text-sm text-[var(--danger)] hover:underline px-3 py-2"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
