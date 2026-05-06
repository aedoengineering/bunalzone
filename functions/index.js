'use strict';

const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

// ─── Config (functions/.env) ────────────────────────────────────────────────
const cfg = {
  adminToken:        process.env.ADMIN_TOKEN,
  websiteUrl:        process.env.WEBSITE_URL || 'https://bunalzone.com',
  semaphoreKey:      process.env.SEMAPHORE_API_KEY,
  semaphoreSender:   process.env.SEMAPHORE_SENDER_NAME || 'BUNALZONE',
};

// ─── Court catalog ──────────────────────────────────────────────────────────
const COURTS = {
  main: { id: 'main', name: 'Bunal Zone Court 1' },
};

const OPEN_HOUR  = 7;
const CLOSE_HOUR = 22;
const DAY_RATE   = 200;
const NIGHT_RATE = 300;
const NIGHT_HOUR = 17;

function rateForHour(h) { return h >= NIGHT_HOUR ? NIGHT_RATE : DAY_RATE; }
function totalForHours(hours) { return hours.reduce((s, h) => s + rateForHour(h), 0); }
function hourLabel(h) {
  const x = h % 12 === 0 ? 12 : h % 12;
  return `${x}:00 ${h < 12 ? 'AM' : 'PM'}`;
}

// ─── Pass key (BZ-XXXXX, 5 ambiguity-free chars) ────────────────────────────
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars, no 0/1/I/O/L
function generatePassKey() {
  let s = '';
  for (let i = 0; i < 5; i++) {
    s += KEY_ALPHABET[Math.floor(Math.random() * KEY_ALPHABET.length)];
  }
  return `BZ-${s}`;
}
async function issueUniquePassKey() {
  for (let i = 0; i < 12; i++) {
    const candidate = generatePassKey();
    const snap = await db.collection('bookings').where('passKey', '==', candidate).limit(1).get();
    if (snap.empty) return candidate;
  }
  throw new Error('Could not generate unique pass key');
}

// ─── Phone number normalization for PH ─────────────────────────────────────
// Semaphore expects 09XXXXXXXXX (no +63, no spaces).
function normalizePhPhone(raw) {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length === 12) return '0' + digits.slice(2);
  if (digits.startsWith('09') && digits.length === 11) return digits;
  if (digits.startsWith('9') && digits.length === 10) return '0' + digits;
  return null;
}

// ─── SMS send via Semaphore — silently no-ops if key not set ───────────────
async function sendSms(to, message) {
  if (!cfg.semaphoreKey) {
    console.log('[SMS skipped — no SEMAPHORE_API_KEY]', to, message);
    return { skipped: true };
  }
  const phone = normalizePhPhone(to);
  if (!phone) {
    console.warn('[SMS skipped — invalid phone]', to);
    return { skipped: true, reason: 'invalid_phone' };
  }
  try {
    const body = new URLSearchParams({
      apikey:     cfg.semaphoreKey,
      number:     phone,
      message:    message,
      sendername: cfg.semaphoreSender,
    });
    const res = await fetch('https://api.semaphore.co/api/v4/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const text = await res.text();
    if (!res.ok) {
      console.error('[SMS failed]', res.status, text);
      return { ok: false, error: text };
    }
    console.log('[SMS sent]', phone, '·', message.length, 'chars');
    return { ok: true };
  } catch (err) {
    console.error('[SMS error]', err.message);
    return { ok: false, error: err.message };
  }
}

// ════════════════════════════════════════════════════════════════════════════
// SUBMIT MANUAL BOOKING + PAYMENT PROOF
// ════════════════════════════════════════════════════════════════════════════
exports.submitManualBookingPayment = onRequest(
  { cors: true, memory: '512MiB' },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    const {
      clientId, courtId, date, hours,
      customerName, customerPhone,
      channel, referenceNumber, senderName, amountSent,
      screenshotBase64, screenshotMime,
    } = req.body || {};

    if (!clientId) return res.status(400).json({ error: 'clientId required' });
    const court = COURTS[courtId];
    if (!court) return res.status(400).json({ error: 'Unknown court' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'Invalid date' });
    if (!Array.isArray(hours) || hours.length === 0) return res.status(400).json({ error: 'No hours selected' });
    for (const h of hours) {
      if (typeof h !== 'number' || h < OPEN_HOUR || h > CLOSE_HOUR) {
        return res.status(400).json({ error: `Invalid hour: ${h}` });
      }
    }
    if (!customerName || customerName.trim().length < 2) return res.status(400).json({ error: 'Name required' });
    const phone = normalizePhPhone(customerPhone);
    if (!phone) return res.status(400).json({ error: 'Valid PH mobile number required (e.g. 09xxxxxxxxx)' });
    if (channel !== 'gcash') return res.status(400).json({ error: 'Only gcash channel supported' });
    if (!referenceNumber || referenceNumber.trim().length < 4) return res.status(400).json({ error: 'Reference number required' });
    if (!screenshotBase64) return res.status(400).json({ error: 'Screenshot required' });
    if (!/^image\/(png|jpe?g|webp)$/i.test(screenshotMime || '')) {
      return res.status(400).json({ error: 'Screenshot must be PNG, JPG, or WEBP' });
    }
    const buf = Buffer.from(screenshotBase64, 'base64');
    if (buf.length > 6 * 1024 * 1024) return res.status(400).json({ error: 'Screenshot too large (max 6 MB)' });

    const sortedHours = [...hours].sort((a, b) => a - b);
    const amount = totalForHours(sortedHours);

    try {
      const bookingRef = db.collection('bookings').doc();
      const bookingId  = bookingRef.id;

      // ── Atomically reserve slots ─────────────────────────────────────────
      await db.runTransaction(async (tx) => {
        const slotRefs = sortedHours.map((h) =>
          db.collection('reserved_slots').doc(`${courtId}_${date}_${h}`),
        );
        const slotSnaps = await Promise.all(slotRefs.map((r) => tx.get(r)));
        for (let i = 0; i < slotSnaps.length; i++) {
          const s = slotSnaps[i];
          if (s.exists) {
            const data = s.data();
            if (data.status === 'Confirmed' || data.status === 'Pending') {
              throw new Error(`Slot ${hourLabel(sortedHours[i])} is no longer available.`);
            }
          }
        }
        for (let i = 0; i < slotRefs.length; i++) {
          tx.set(slotRefs[i], {
            courtId,
            date,
            hour: sortedHours[i],
            userId:    clientId,
            clientId,
            bookingId,
            status:    'Pending',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
        tx.set(bookingRef, {
          clientId,
          userId: clientId,
          courtId,
          courtName: court.name,
          date,
          hours: sortedHours,
          startTime: hourLabel(sortedHours[0]),
          amount,
          status: 'AwaitingVerification',
          customerName:  customerName.trim(),
          customerPhone: phone,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });

      // ── Upload screenshot ────────────────────────────────────────────────
      const ext  = screenshotMime.split('/')[1].replace('jpeg', 'jpg');
      const path = `payment-proofs/${bookingId}.${ext}`;
      await admin.storage().bucket().file(path).save(buf, {
        contentType: screenshotMime,
        resumable:   false,
        metadata:    { metadata: { bookingId, clientId } },
      });

      // ── Pending payment doc ──────────────────────────────────────────────
      await db.collection('payments_pending').doc(bookingId).set({
        bookingId,
        clientId,
        courtId,
        courtName: court.name,
        date,
        hours: sortedHours,
        amount,
        channel,
        referenceNumber: referenceNumber.trim(),
        senderName: (senderName || customerName).trim(),
        amountSent: amountSent || amount,
        customerName:  customerName.trim(),
        customerPhone: phone,
        screenshotPath: path,
        status:    'pending',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // ── SMS the customer that we received the payment (non-blocking) ─────
      sendSms(
        phone,
        `Bunal Zone: We got your booking for ${date} (${sortedHours.map(hourLabel).join(', ')}). We will verify your GCash payment and SMS your pass key shortly.`,
      ).catch((err) => console.error('confirmation SMS failed:', err.message));

      return res.json({
        ok: true,
        bookingId,
        message: 'Booking submitted. We will verify and SMS your pass key shortly.',
      });
    } catch (err) {
      console.error('submitManualBookingPayment error:', err);
      return res.status(409).json({ error: err.message || 'Could not submit booking.' });
    }
  },
);

// ════════════════════════════════════════════════════════════════════════════
// LIST PENDING (admin)
// ════════════════════════════════════════════════════════════════════════════
exports.listPendingBookings = onRequest(
  { cors: true },
  async (req, res) => {
    if (req.headers['x-admin-token'] !== cfg.adminToken || !cfg.adminToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
      const filter = (req.query.status || 'pending').toString();
      const snap = await db.collection('payments_pending')
        .where('status', '==', filter)
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get();

      const items = await Promise.all(snap.docs.map(async (d) => {
        const data = d.data();
        let screenshotUrl = null;
        if (data.screenshotPath) {
          try {
            const [url] = await admin.storage().bucket().file(data.screenshotPath)
              .getSignedUrl({ action: 'read', expires: Date.now() + 60 * 60 * 1000 });
            screenshotUrl = url;
          } catch (e) { /* ignore */ }
        }
        return {
          id: d.id,
          ...data,
          createdAt: data.createdAt?.toDate?.().toISOString() || null,
          screenshotUrl,
        };
      }));
      return res.json({ items });
    } catch (err) {
      console.error('listPendingBookings error:', err);
      return res.status(500).json({ error: 'List failed' });
    }
  },
);

// ════════════════════════════════════════════════════════════════════════════
// APPROVE BOOKING (admin) → generates pass key, confirms slots, SMS user
// ════════════════════════════════════════════════════════════════════════════
exports.approveBooking = onRequest(
  { cors: true },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
    if (req.headers['x-admin-token'] !== cfg.adminToken || !cfg.adminToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { bookingId } = req.body || {};
    if (!bookingId) return res.status(400).json({ error: 'bookingId required' });

    try {
      const bookingRef = db.collection('bookings').doc(bookingId);
      const pendingRef = db.collection('payments_pending').doc(bookingId);
      const [bSnap, pSnap] = await Promise.all([bookingRef.get(), pendingRef.get()]);
      if (!bSnap.exists) return res.status(404).json({ error: 'Booking not found' });

      const b = bSnap.data();
      if (b.status === 'Confirmed' && b.passKey) {
        return res.json({ ok: true, alreadyApproved: true, passKey: b.passKey });
      }

      const passKey = await issueUniquePassKey();

      const batch = db.batch();
      batch.update(bookingRef, {
        status:     'Confirmed',
        passKey,
        approvedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      if (pSnap.exists) {
        batch.update(pendingRef, {
          status:     'approved',
          passKey,
          approvedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
      for (const h of (b.hours || [])) {
        const slotRef = db.collection('reserved_slots').doc(`${b.courtId}_${b.date}_${h}`);
        batch.update(slotRef, { status: 'Confirmed', passKey });
      }
      await batch.commit();

      // ── SMS the pass key (non-blocking) ─────────────────────────────────
      const ticketUrl = `${cfg.websiteUrl}/ticket/${bookingId}`;
      const hoursStr = (b.hours || []).map(hourLabel).join(', ');
      sendSms(
        b.customerPhone,
        `Bunal Zone: Booking CONFIRMED.
Pass key: ${passKey}
${b.date} | ${hoursStr}
${b.courtName}
Show this at the desk. Ticket: ${ticketUrl}`,
      ).catch((err) => console.error('passkey SMS failed:', err.message));

      return res.json({ ok: true, passKey });
    } catch (err) {
      console.error('approveBooking error:', err);
      return res.status(500).json({ error: 'Approval failed' });
    }
  },
);

// ════════════════════════════════════════════════════════════════════════════
// REJECT BOOKING (admin) → frees slots, SMS user
// ════════════════════════════════════════════════════════════════════════════
exports.rejectBooking = onRequest(
  { cors: true },
  async (req, res) => {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
    if (req.headers['x-admin-token'] !== cfg.adminToken || !cfg.adminToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { bookingId, reason } = req.body || {};
    if (!bookingId) return res.status(400).json({ error: 'bookingId required' });

    try {
      const bookingRef = db.collection('bookings').doc(bookingId);
      const pendingRef = db.collection('payments_pending').doc(bookingId);
      const bSnap = await bookingRef.get();
      if (!bSnap.exists) return res.status(404).json({ error: 'Booking not found' });
      const b = bSnap.data();

      const batch = db.batch();
      batch.update(bookingRef, {
        status: 'Rejected',
        rejectionReason: reason || null,
        rejectedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      batch.update(pendingRef, {
        status: 'rejected',
        rejectionReason: reason || null,
        rejectedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      for (const h of (b.hours || [])) {
        batch.delete(db.collection('reserved_slots').doc(`${b.courtId}_${b.date}_${h}`));
      }
      await batch.commit();

      sendSms(
        b.customerPhone,
        `Bunal Zone: We could not verify your GCash payment for ${b.date}.${reason ? ' Reason: ' + reason : ''} Please re-book or message us if this is a mistake.`,
      ).catch((err) => console.error('reject SMS failed:', err.message));

      return res.json({ ok: true });
    } catch (err) {
      console.error('rejectBooking error:', err);
      return res.status(500).json({ error: 'Reject failed' });
    }
  },
);

// ════════════════════════════════════════════════════════════════════════════
// LOOKUP PASS KEY (admin) — desk-side check
// ════════════════════════════════════════════════════════════════════════════
exports.lookupPassKey = onRequest(
  { cors: true },
  async (req, res) => {
    if (req.headers['x-admin-token'] !== cfg.adminToken || !cfg.adminToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const passKey = (req.query.passKey || '').toString().trim().toUpperCase();
    if (!/^BZ-[A-Z2-9]{5}$/.test(passKey)) {
      return res.status(400).json({ error: 'Invalid pass key format' });
    }
    try {
      const snap = await db.collection('bookings')
        .where('passKey', '==', passKey).limit(1).get();
      if (snap.empty) return res.json({ found: false });
      const d = snap.docs[0];
      const data = d.data();
      return res.json({
        found: true,
        bookingId: d.id,
        passKey,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        courtName: data.courtName,
        date: data.date,
        hours: data.hours,
        amount: data.amount,
        status: data.status,
        startTime: data.startTime,
      });
    } catch (err) {
      console.error('lookupPassKey error:', err);
      return res.status(500).json({ error: 'Lookup failed' });
    }
  },
);

// ════════════════════════════════════════════════════════════════════════════
// GET BOOKING (public, by ID — used by /ticket page)
// ════════════════════════════════════════════════════════════════════════════
exports.getBooking = onRequest(
  { cors: true },
  async (req, res) => {
    const id = (req.query.id || '').toString().trim();
    if (!id) return res.status(400).json({ error: 'id required' });
    try {
      const snap = await db.collection('bookings').doc(id).get();
      if (!snap.exists) return res.status(404).json({ error: 'Not found' });
      const d = snap.data();
      // Strip sensitive fields just in case
      return res.json({
        id: snap.id,
        courtName:    d.courtName,
        date:         d.date,
        hours:        d.hours,
        amount:       d.amount,
        status:       d.status,
        passKey:      d.passKey || null,
        customerName: d.customerName,
        // mask phone except last 4 digits
        customerPhone: d.customerPhone
          ? d.customerPhone.replace(/.(?=.{4})/g, '•')
          : null,
      });
    } catch (err) {
      console.error('getBooking error:', err);
      return res.status(500).json({ error: 'Fetch failed' });
    }
  },
);
