"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Slot,
  loadAvailability,
  totalForHours,
  COURT_ID,
  COURT_NAME,
  submitBookingWithPayment,
  dateKey,
  getOrCreateClientId,
  loadCustomer,
  saveCustomer,
} from "@/lib/booking";

const WEEK_DAYS = 14;

const GCASH_NUMBER =
  process.env.NEXT_PUBLIC_GCASH_NUMBER || "+63 9XX XXX XXXX";
const GCASH_NAME =
  process.env.NEXT_PUBLIC_GCASH_NAME || "Bunal Zone Pickleball";

type Step = "select" | "pay" | "submitted";

export default function BookPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("select");

  const [date, setDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(
    null,
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [senderName, setSenderName] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const c = loadCustomer();
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSelected([]);
    loadAvailability(date)
      .then((s) => !cancelled && setSlots(s))
      .catch((e) => {
        console.error(e);
        if (!cancelled) setError("Couldn't load court availability.");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [date]);

  const dates = useMemo(() => {
    const arr: Date[] = [];
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    for (let i = 0; i < WEEK_DAYS; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  const total = useMemo(() => totalForHours(selected), [selected]);

  const toggleSlot = (s: Slot) => {
    if (s.status !== "Available") return;
    setSelected((prev) =>
      prev.includes(s.hour)
        ? prev.filter((h) => h !== s.hour)
        : [...prev, s.hour].sort((a, b) => a - b),
    );
  };

  const handleScreenshot = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) {
      setScreenshot(null);
      setScreenshotPreview(null);
      return;
    }
    setScreenshot(f);
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const goToPay = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (selected.length === 0) {
      setError("Pick at least one time slot.");
      return;
    }
    if (!name.trim() || !phone.trim()) {
      setError("Please fill in your name and phone number.");
      return;
    }
    saveCustomer({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
    if (!senderName) setSenderName(name.trim());
    setStep("pay");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!referenceNumber.trim() || referenceNumber.trim().length < 4) {
      setError("Enter the GCash reference number from your receipt.");
      return;
    }
    if (!screenshot) {
      setError("Upload your GCash payment screenshot.");
      return;
    }
    setSubmitting(true);
    try {
      const clientId = getOrCreateClientId();
      const { bookingId } = await submitBookingWithPayment({
        clientId,
        courtId: COURT_ID,
        date,
        hours: selected,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        referenceNumber: referenceNumber.trim(),
        senderName: senderName.trim() || name.trim(),
        amountSent: total,
        screenshot,
      });
      setSubmittedBookingId(bookingId);
      setStep("submitted");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "submitted") {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="card p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] mx-auto mb-5 flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12L10 17L20 7"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">Payment submitted</h1>
          <p className="text-[var(--text-secondary)] mb-6">
            We&apos;ve received your booking and screenshot. Our admin will
            verify your GCash payment shortly. Once confirmed, you&apos;ll get
            a unique <b>5-character pass key</b> to show at the desk on your
            play day.
          </p>
          <div className="bg-[var(--surface-alt)] rounded-xl p-4 text-left text-sm space-y-2 mb-6">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Booking ID</span>
              <code className="text-xs">{submittedBookingId}</code>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Status</span>
              <span className="badge badge-pending">Awaiting verification</span>
            </div>
          </div>
          <div className="flex gap-3 justify-center">
            <Link href="/my-bookings" className="btn-primary">
              Track my bookings →
            </Link>
            <button
              onClick={() => router.push("/")}
              className="btn-secondary"
            >
              Back home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-sm text-[var(--brand)] font-semibold uppercase tracking-wider mb-2">
          {step === "select" ? "Step 1 — Pick a slot" : "Step 2 — Pay & confirm"}
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
          {step === "select" ? COURT_NAME : "Pay with GCash"}
        </h1>
        <p className="text-[var(--text-secondary)] mt-2">
          {step === "select"
            ? "Pick your date and tap any open hour. Multiple hours? Tap them all."
            : "Send the payment, then upload your screenshot below."}
        </p>
      </div>

      {step === "select" && (
        <>
          {/* Date picker rail */}
          <div className="mb-8 -mx-4 sm:mx-0 overflow-x-auto">
            <div className="flex gap-2 px-4 sm:px-0">
              {dates.map((d) => {
                const isSel = dateKey(d) === dateKey(date);
                return (
                  <button
                    key={dateKey(d)}
                    onClick={() => setDate(d)}
                    className={`shrink-0 w-20 py-3 rounded-xl border text-center transition ${
                      isSel
                        ? "bg-[var(--brand)] border-[var(--brand)] text-white"
                        : "bg-[var(--surface)] border-[var(--border)] hover:border-[rgba(255,255,255,0.25)]"
                    }`}
                  >
                    <div className="text-xs uppercase tracking-wider opacity-80">
                      {d.toLocaleDateString("en-US", { weekday: "short" })}
                    </div>
                    <div className="text-2xl font-bold mt-1">{d.getDate()}</div>
                    <div className="text-xs opacity-80">
                      {d.toLocaleDateString("en-US", { month: "short" })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">
                    {date.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </h2>
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[var(--warn)]" />
                      Night ₱300
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                      Day ₱200
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {slots.length === 0 && loading
                    ? Array.from({ length: 16 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-14 rounded-xl bg-[var(--surface-alt)] animate-pulse"
                        />
                      ))
                    : slots.map((s) => {
                        const isSelected = selected.includes(s.hour);
                        const cls = [
                          "slot",
                          s.isNight ? "slot-night" : "",
                          s.status === "Booked" || s.status === "Pending"
                            ? "slot-booked"
                            : "",
                          s.status === "Past" ? "slot-disabled" : "",
                          isSelected ? "slot-selected" : "",
                        ]
                          .filter(Boolean)
                          .join(" ");
                        return (
                          <button
                            key={s.hour}
                            type="button"
                            className={cls}
                            onClick={() => toggleSlot(s)}
                            disabled={s.status !== "Available"}
                          >
                            <div>{s.label}</div>
                            <div className="text-[11px] opacity-80 mt-0.5">
                              ₱{s.rate}
                            </div>
                          </button>
                        );
                      })}
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-24 self-start">
              <form onSubmit={goToPay} className="card p-5 space-y-4">
                <h3 className="font-semibold">Booking summary</h3>
                <SummaryBlock
                  date={date}
                  selected={selected}
                  total={total}
                />
                <div className="space-y-3">
                  <Field
                    label="Full name"
                    value={name}
                    onChange={setName}
                    placeholder="Juan Dela Cruz"
                  />
                  <Field
                    label="Phone"
                    value={phone}
                    onChange={setPhone}
                    placeholder="+639xx xxx xxxx"
                    type="tel"
                  />
                  <Field
                    label="Email (optional, for pass key)"
                    value={email}
                    onChange={setEmail}
                    placeholder="you@email.com"
                    type="email"
                  />
                </div>

                {error && (
                  <div className="text-sm text-[var(--danger)] bg-[rgba(239,68,68,0.10)] border border-[rgba(239,68,68,0.30)] rounded-lg p-3">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={selected.length === 0}
                  className="btn-primary w-full"
                >
                  Continue → Pay ₱{total.toLocaleString()}
                </button>
              </form>
            </aside>
          </div>
        </>
      )}

      {step === "pay" && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Pay instructions */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-6">
              <h2 className="font-semibold mb-1">Send payment via GCash</h2>
              <p className="text-sm text-[var(--text-secondary)] mb-5">
                Open GCash → Send Money → use the details below. Make sure the
                amount matches exactly.
              </p>
              <div className="bg-[var(--surface-alt)] rounded-xl p-5 space-y-3">
                <CopyRow label="GCash number" value={GCASH_NUMBER} />
                <CopyRow label="Account name" value={GCASH_NAME} />
                <CopyRow
                  label="Amount to send"
                  value={`₱${total.toLocaleString()}.00`}
                  highlight
                />
              </div>
              <ol className="mt-5 space-y-2 text-sm text-[var(--text-secondary)] list-decimal list-inside">
                <li>Send exactly ₱{total.toLocaleString()} via GCash.</li>
                <li>Screenshot the success page (with reference #).</li>
                <li>Upload the screenshot below + paste the reference #.</li>
                <li>We verify within 24 hours and email your pass key.</li>
              </ol>
            </div>

            <form onSubmit={handleSubmit} className="card p-6 space-y-4">
              <h2 className="font-semibold">Upload proof</h2>
              <Field
                label="GCash reference number"
                value={referenceNumber}
                onChange={setReferenceNumber}
                placeholder="e.g. 7012 345 6789"
              />
              <Field
                label="Sender's GCash name (if different from above)"
                value={senderName}
                onChange={setSenderName}
                placeholder="Name on GCash account"
              />

              <div>
                <span className="block text-xs text-[var(--text-secondary)] mb-1.5 font-medium">
                  Payment screenshot
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleScreenshot}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-[var(--border)] hover:border-[var(--brand)] rounded-xl p-6 text-center transition"
                >
                  {screenshotPreview ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={screenshotPreview}
                        alt="screenshot preview"
                        className="max-h-48 mx-auto rounded-lg mb-3"
                      />
                      <p className="text-xs text-[var(--text-muted)]">
                        Click to replace
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-[var(--text-secondary)]">
                        Click to upload your GCash screenshot
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        PNG, JPG, or WEBP · max 6 MB
                      </p>
                    </>
                  )}
                </button>
              </div>

              {error && (
                <div className="text-sm text-[var(--danger)] bg-[rgba(239,68,68,0.10)] border border-[rgba(239,68,68,0.30)] rounded-lg p-3">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep("select")}
                  className="btn-secondary flex-1"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex-1"
                >
                  {submitting ? "Submitting…" : "Submit for verification"}
                </button>
              </div>
            </form>
          </div>

          <aside className="lg:sticky lg:top-24 self-start">
            <div className="card p-5">
              <h3 className="font-semibold mb-3">Booking summary</h3>
              <SummaryBlock date={date} selected={selected} total={total} />
              <div className="mt-4 text-xs text-[var(--text-muted)]">
                <div>Booked under: {name}</div>
                <div>Phone: {phone}</div>
                {email && <div>Email: {email}</div>}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function SummaryBlock({
  date,
  selected,
  total,
}: {
  date: Date;
  selected: number[];
  total: number;
}) {
  return (
    <div className="bg-[var(--surface-alt)] rounded-xl p-4 space-y-2 text-sm">
      <Row label="Court" value={COURT_NAME} />
      <Row
        label="Date"
        value={date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      />
      <Row
        label="Hours"
        value={
          selected.length === 0
            ? "—"
            : selected
                .map((h) => `${h % 12 || 12}${h < 12 ? "a" : "p"}`)
                .join(", ")
        }
      />
      <div className="h-px bg-[var(--border)] my-2" />
      <div className="flex justify-between font-semibold">
        <span>Total</span>
        <span className="text-lg">₱{total.toLocaleString()}</span>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs text-[var(--text-secondary)] mb-1.5 font-medium">
        {label}
      </span>
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
      />
    </label>
  );
}

function CopyRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider">
          {label}
        </div>
        <div
          className={`font-mono ${
            highlight
              ? "text-2xl font-bold text-[var(--brand)]"
              : "text-base"
          }`}
        >
          {value}
        </div>
      </div>
      <button
        type="button"
        onClick={copy}
        className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border)] hover:border-white"
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
}
