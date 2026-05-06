import {
  collection,
  query,
  where,
  getDocs,
  Timestamp,
} from "firebase/firestore";
import { getDb, isFirebaseConfigured } from "./firebase";

export const OPEN_HOUR = 7;
export const CLOSE_HOUR = 22;
export const DAY_RATE = 200;
export const NIGHT_RATE = 300;
export const NIGHT_THRESHOLD_HOUR = 17;

export const COURT_ID = process.env.NEXT_PUBLIC_DEFAULT_COURT_ID || "main";
export const COURT_NAME =
  process.env.NEXT_PUBLIC_DEFAULT_COURT_NAME || "Bunal Zone Court 1";

const FUNCTIONS_BASE =
  process.env.NEXT_PUBLIC_FUNCTIONS_BASE_URL ||
  // sensible fallback for local dev with emulator
  (typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:5001/__/region/asia-southeast1"
    : "");

export type SlotStatus = "Available" | "Booked" | "Pending" | "Past";

export interface Slot {
  hour: number;
  label: string;
  status: SlotStatus;
  isNight: boolean;
  rate: number;
}

export type BookingStatus =
  | "AwaitingVerification"
  | "Confirmed"
  | "Rejected"
  | "Cancelled"
  | "Expired";

export interface Booking {
  id: string;
  courtId: string;
  courtName: string;
  date: string;
  hours: number[];
  amount: number;
  status: BookingStatus;
  passKey?: string;
  createdAt?: Timestamp;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  rejectionReason?: string;
}

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:00 ${hour < 12 ? "AM" : "PM"}`;
}

export function rateForHour(hour: number): number {
  return hour >= NIGHT_THRESHOLD_HOUR ? NIGHT_RATE : DAY_RATE;
}

export function isNight(hour: number): boolean {
  return hour >= NIGHT_THRESHOLD_HOUR;
}

export function totalForHours(hours: number[]): number {
  return hours.reduce((sum, h) => sum + rateForHour(h), 0);
}

function buildSlots(
  date: Date,
  taken: Map<number, "Booked" | "Pending">,
): Slot[] {
  const now = new Date();
  const isToday = dateKey(now) === dateKey(date);
  const slots: Slot[] = [];
  for (let hour = OPEN_HOUR; hour <= CLOSE_HOUR; hour++) {
    const isPast = isToday && hour <= now.getHours();
    const t = taken.get(hour);
    let status: SlotStatus = "Available";
    if (t === "Booked") status = "Booked";
    else if (t === "Pending") status = "Pending";
    else if (isPast) status = "Past";
    slots.push({
      hour,
      label: hourLabel(hour),
      status,
      isNight: isNight(hour),
      rate: rateForHour(hour),
    });
  }
  return slots;
}

export async function loadAvailability(
  date: Date,
  courtId: string = COURT_ID,
): Promise<Slot[]> {
  if (!isFirebaseConfigured()) return buildSlots(date, new Map());
  const db = getDb();
  if (!db) return buildSlots(date, new Map());

  const dKey = dateKey(date);
  const taken = new Map<number, "Booked" | "Pending">();
  try {
    const q = query(
      collection(db, "reserved_slots"),
      where("date", "==", dKey),
      where("courtId", "==", courtId),
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const h = data.hour;
      const status = data.status;
      if (typeof h !== "number") return;
      if (status === "Confirmed") taken.set(h, "Booked");
      else if (status === "Pending") taken.set(h, "Pending");
    });
  } catch (e) {
    console.warn("loadAvailability fallback", e);
  }
  return buildSlots(date, taken);
}

const CLIENT_ID_KEY = "bz_client_id";
const CUSTOMER_KEY = "bz_customer";
const BOOKING_IDS_KEY = "bz_booking_ids";

export function getOrCreateClientId(): string {
  if (typeof window === "undefined") return "anon";
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id =
      "c_" +
      Math.random().toString(36).slice(2, 10) +
      Date.now().toString(36);
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export interface SavedCustomer {
  name: string;
  phone: string;
  email: string;
}

export function loadCustomer(): SavedCustomer {
  if (typeof window === "undefined") return { name: "", phone: "", email: "" };
  try {
    const raw = localStorage.getItem(CUSTOMER_KEY);
    if (!raw) return { name: "", phone: "", email: "" };
    return JSON.parse(raw);
  } catch {
    return { name: "", phone: "", email: "" };
  }
}

export function saveCustomer(c: SavedCustomer) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
}

function rememberBookingId(id: string) {
  if (typeof window === "undefined") return;
  try {
    const ids: string[] = JSON.parse(
      localStorage.getItem(BOOKING_IDS_KEY) || "[]",
    );
    if (!ids.includes(id)) {
      ids.unshift(id);
      localStorage.setItem(BOOKING_IDS_KEY, JSON.stringify(ids.slice(0, 50)));
    }
  } catch {
    /* ignore */
  }
}

function getRememberedBookingIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(BOOKING_IDS_KEY) || "[]");
  } catch {
    return [];
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function submitBookingWithPayment(args: {
  clientId: string;
  courtId: string;
  date: Date;
  hours: number[];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  referenceNumber: string;
  senderName: string;
  amountSent: number;
  screenshot: File;
}): Promise<{ bookingId: string }> {
  if (!FUNCTIONS_BASE) {
    throw new Error(
      "Cloud Functions URL not set. Add NEXT_PUBLIC_FUNCTIONS_BASE_URL to .env.local.",
    );
  }
  if (args.screenshot.size > 6 * 1024 * 1024) {
    throw new Error("Screenshot is too large (max 6 MB).");
  }

  const screenshotBase64 = await fileToBase64(args.screenshot);

  const res = await fetch(
    `${FUNCTIONS_BASE}/submitManualBookingPayment`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: args.clientId,
        courtId: args.courtId,
        date: dateKey(args.date),
        hours: args.hours,
        customerName: args.customerName,
        customerPhone: args.customerPhone,
        customerEmail: args.customerEmail,
        channel: "gcash",
        referenceNumber: args.referenceNumber,
        senderName: args.senderName,
        amountSent: args.amountSent,
        screenshotBase64,
        screenshotMime: args.screenshot.type,
      }),
    },
  );
  const data = (await res.json()) as { ok?: boolean; bookingId?: string; error?: string };
  if (!res.ok || !data.ok || !data.bookingId) {
    throw new Error(data.error || "Could not submit booking.");
  }
  rememberBookingId(data.bookingId);
  return { bookingId: data.bookingId };
}

/**
 * Loads bookings for this device, by:
 *   1. Querying Firestore by clientId (recent bookings),
 *   2. Plus any booking IDs we cached in localStorage (covers status updates after admin action).
 */
export async function listMyBookings(clientId: string): Promise<Booking[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  if (!db) return [];

  const map = new Map<string, Booking>();

  // ── Query by clientId ─────────────────────────────────────────────────────
  try {
    const q = query(
      collection(db, "bookings"),
      where("clientId", "==", clientId),
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      map.set(d.id, mapBooking(d.id, data));
    });
  } catch (e) {
    console.warn("listMyBookings clientId query failed", e);
  }

  // ── Also fetch any locally remembered IDs (chunked __name__ in by 10) ─────
  const remembered = getRememberedBookingIds().filter((id) => !map.has(id));
  if (remembered.length > 0) {
    const { documentId, getDoc, doc } = await import("firebase/firestore");
    void documentId;
    await Promise.all(
      remembered.map(async (id) => {
        try {
          const s = await getDoc(doc(db, "bookings", id));
          if (s.exists()) map.set(s.id, mapBooking(s.id, s.data()));
        } catch {
          /* ignore */
        }
      }),
    );
  }

  const list = Array.from(map.values());
  list.sort(
    (a, b) =>
      (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0),
  );
  return list;
}

function mapBooking(id: string, data: Record<string, unknown>): Booking {
  return {
    id,
    courtId: String(data.courtId ?? ""),
    courtName: String(data.courtName ?? ""),
    date: String(data.date ?? ""),
    hours: Array.isArray(data.hours) ? (data.hours as number[]) : [],
    amount: Number(data.amount ?? 0),
    status: (data.status as BookingStatus) ?? "AwaitingVerification",
    passKey: typeof data.passKey === "string" ? data.passKey : undefined,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : undefined,
    customerName:
      typeof data.customerName === "string" ? data.customerName : undefined,
    customerPhone:
      typeof data.customerPhone === "string" ? data.customerPhone : undefined,
    customerEmail:
      typeof data.customerEmail === "string" ? data.customerEmail : undefined,
    rejectionReason:
      typeof data.rejectionReason === "string"
        ? data.rejectionReason
        : undefined,
  };
}

// ── Admin client helpers (used by /admin) ─────────────────────────────────
export interface PendingPayment {
  id: string;
  bookingId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  courtName: string;
  date: string;
  hours: number[];
  amount: number;
  channel: string;
  referenceNumber: string;
  senderName?: string;
  amountSent?: number;
  screenshotUrl?: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
}

export async function adminListPending(
  token: string,
  status: "pending" | "approved" | "rejected" = "pending",
): Promise<PendingPayment[]> {
  if (!FUNCTIONS_BASE) throw new Error("Functions URL not configured");
  const res = await fetch(
    `${FUNCTIONS_BASE}/listPendingBookings?status=${status}`,
    { headers: { "x-admin-token": token } },
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "List failed");
  return (data.items || []) as PendingPayment[];
}

export async function adminApprove(
  token: string,
  bookingId: string,
): Promise<{ passKey: string }> {
  if (!FUNCTIONS_BASE) throw new Error("Functions URL not configured");
  const res = await fetch(`${FUNCTIONS_BASE}/approveBooking`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-token": token },
    body: JSON.stringify({ bookingId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Approve failed");
  return { passKey: data.passKey };
}

export async function adminReject(
  token: string,
  bookingId: string,
  reason?: string,
): Promise<void> {
  if (!FUNCTIONS_BASE) throw new Error("Functions URL not configured");
  const res = await fetch(`${FUNCTIONS_BASE}/rejectBooking`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-token": token },
    body: JSON.stringify({ bookingId, reason }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Reject failed");
}

export async function adminLookup(
  token: string,
  passKey: string,
): Promise<{
  found: boolean;
  customerName?: string;
  customerPhone?: string;
  courtName?: string;
  date?: string;
  hours?: number[];
  status?: string;
  amount?: number;
}> {
  if (!FUNCTIONS_BASE) throw new Error("Functions URL not configured");
  const res = await fetch(
    `${FUNCTIONS_BASE}/lookupPassKey?passKey=${encodeURIComponent(passKey)}`,
    { headers: { "x-admin-token": token } },
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Lookup failed");
  return data;
}
