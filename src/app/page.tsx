import Link from "next/link";

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-glow relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-24 sm:pt-24 sm:pb-32 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)] mb-6 fade-up">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] pulse-dot" />
            Open today · 7:00 AM – 10:00 PM
          </div>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.05] fade-up">
            Pickleball,
            <br />
            <span className="text-[var(--brand)]">booked in seconds.</span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-[var(--text-secondary)] max-w-2xl mx-auto fade-up">
            Bunal Zone is the easiest way to lock in your court time. See
            real-time availability, pay with GCash, and just show up and play.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center fade-up">
            <Link href="/book" className="btn-primary">
              Book a court →
            </Link>
            <Link href="#pricing" className="btn-secondary">
              See pricing
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-3 max-w-md mx-auto text-center gap-2 fade-up">
            <Stat value="2 min" label="To book" />
            <Stat value="₱200" label="Day rate / hr" />
            <Stat value="GCash" label="Instant pay" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 sm:py-28 border-t border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-sm uppercase tracking-widest text-[var(--brand)] font-semibold mb-3">
              Why Bunal Zone
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight">
              Built for players, not paperwork.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <Feature
              icon={<IconClock />}
              title="Real-time availability"
              body="Live court status updates the second a slot opens. No double bookings, no awkward calls."
            />
            <Feature
              icon={<IconBolt />}
              title="GCash in one tap"
              body="Skip the cash drawer. Pay instantly with GCash and your booking is locked in. Receipts to your inbox."
            />
            <Feature
              icon={<IconShield />}
              title="No-show protection"
              body="Slots auto-release after 10 minutes if payment isn't completed, so courts stay open for everyone."
            />
            <Feature
              icon={<IconCalendar />}
              title="Book up to 30 days ahead"
              body="Lock in your weekly game with friends. Recurring? Coming soon."
            />
            <Feature
              icon={<IconUsers />}
              title="See who's playing"
              body="Browse who has booked today and find pickup partners at your skill level."
            />
            <Feature
              icon={<IconStar />}
              title="Premium courts"
              body="Cushioned outdoor surface, regulation lines, brand-new nets. The setup tournament players ask for."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 sm:py-28 border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-sm uppercase tracking-widest text-[var(--brand)] font-semibold mb-3">
              How it works
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight">
              Three steps. That&apos;s it.
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <Step n="01" title="Pick a date & time" body="Tap any open slot from 7 AM to 10 PM. We show what's available right now, in real time." />
            <Step n="02" title="Pay with GCash" body="Confirm your details, hit pay, and finish in the GCash app. Your court is locked in." />
            <Step n="03" title="Show up & play" body="Bring your paddle. We have everything else — courts, nets, balls if you need them." />
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 sm:py-28 border-t border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-sm uppercase tracking-widest text-[var(--brand)] font-semibold mb-3">
              Simple, honest pricing
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight">
              No hidden fees. Ever.
            </h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4 max-w-3xl mx-auto">
            <PriceCard
              tier="Day Rate"
              price="200"
              window="7:00 AM – 4:59 PM"
              perks={["Per court, per hour", "Up to 4 players", "Free WiFi & lounge access"]}
            />
            <PriceCard
              tier="Night Rate"
              price="300"
              window="5:00 PM – 10:00 PM"
              highlight
              perks={["Per court, per hour", "LED court lighting included", "Air-conditioned waiting area"]}
            />
          </div>
          <p className="text-center text-sm text-[var(--text-muted)] mt-6">
            All prices in PHP. Cancellations are free until 2 hours before your slot.
          </p>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-20 sm:py-28 border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-sm uppercase tracking-widest text-[var(--brand)] font-semibold mb-3">
              About Bunal Zone
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight mb-6">
              We built the place we wanted to play at.
            </h2>
            <p className="text-[var(--text-secondary)] leading-relaxed mb-4">
              Bunal Zone started because finding a decent pickleball court
              shouldn&apos;t feel like a part-time job. No DMs to coordinate.
              No &quot;let me check and get back to you.&quot; Just open the
              site, pick a slot, pay, and play.
            </p>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Whether you&apos;re a first-timer or a seasoned 4.0, we&apos;ll
              meet you on the court.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Stat large value="500+" label="Players" />
            <Stat large value="2" label="Premium courts" />
            <Stat large value="15 hrs" label="Open daily" />
            <Stat large value="4.9★" label="Player rating" />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 sm:py-28 border-t border-[var(--border)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-sm uppercase tracking-widest text-[var(--brand)] font-semibold mb-3">
              FAQ
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight">
              Quick answers.
            </h2>
          </div>
          <div className="space-y-3">
            <Faq
              q="Do I need to bring my own paddle?"
              a="If you have one, yes. If not, we have rentals at the desk for ₱50/session. Balls are on the house."
            />
            <Faq
              q="What's your cancellation policy?"
              a="Cancel free up to 2 hours before your slot from the My Bookings page. Within 2 hours, the slot is non-refundable so we can give it to someone on the waitlist."
            />
            <Faq
              q="How does the night rate work?"
              a="Slots starting at 5:00 PM or later are billed at the night rate (₱300/hr). It covers our LED lighting and AC. Slots before 5 PM are ₱200/hr."
            />
            <Faq
              q="Can I book multiple consecutive hours?"
              a="Absolutely. Tap as many slots as you'd like in one go — they'll be combined into a single booking and charge."
            />
            <Faq
              q="What if my GCash payment fails?"
              a="Your slot is held for 10 minutes while you complete payment. If it doesn't go through, the slot opens back up automatically. Try again any time."
            />
            <Faq
              q="Do you have a mobile app?"
              a="Yes — but most players prefer the website now. Same booking, same data, no install."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="py-20 sm:py-28 border-t border-[var(--border)] hero-glow">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight mb-4">
            Ready to play?
          </h2>
          <p className="text-[var(--text-secondary)] text-lg mb-8">
            Find an open court and lock it in — takes about 90 seconds.
          </p>
          <Link href="/book" className="btn-primary">
            Book a court →
          </Link>
        </div>
      </section>
    </>
  );
}

function Stat({ value, label, large }: { value: string; label: string; large?: boolean }) {
  return (
    <div>
      <div className={`font-bold tracking-tight ${large ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`}>
        {value}
      </div>
      <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider mt-1">
        {label}
      </div>
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="card p-6 hover:border-[rgba(255,255,255,0.20)] transition">
      <div className="w-10 h-10 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{body}</p>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="relative pl-14">
      <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-[var(--brand)] text-white font-bold flex items-center justify-center text-sm">
        {n}
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{body}</p>
    </div>
  );
}

function PriceCard({
  tier,
  price,
  window: timeWindow,
  perks,
  highlight,
}: {
  tier: string;
  price: string;
  window: string;
  perks: string[];
  highlight?: boolean;
}) {
  return (
    <div
      className={`card p-8 relative ${
        highlight ? "border-[var(--brand)] shadow-[0_0_0_1px_var(--brand)]" : ""
      }`}
    >
      {highlight && (
        <span className="absolute -top-3 left-6 text-xs font-semibold bg-[var(--brand)] text-white px-3 py-1 rounded-full">
          Most popular
        </span>
      )}
      <div className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
        {tier}
      </div>
      <div className="flex items-baseline gap-1 mb-1">
        <span className="text-2xl">₱</span>
        <span className="text-5xl font-bold tracking-tight">{price}</span>
        <span className="text-[var(--text-muted)] ml-1">/ hour</span>
      </div>
      <div className="text-sm text-[var(--text-muted)] mb-6">{timeWindow}</div>
      <ul className="space-y-2 text-sm">
        {perks.map((p) => (
          <li key={p} className="flex items-center gap-2 text-[var(--text-secondary)]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[var(--accent)] shrink-0">
              <path d="M5 12L10 17L20 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="card p-5 group">
      <summary className="cursor-pointer flex items-center justify-between gap-4 font-semibold list-none">
        {q}
        <span className="text-[var(--text-muted)] group-open:rotate-45 transition-transform text-2xl leading-none">
          +
        </span>
      </summary>
      <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
        {a}
      </p>
    </details>
  );
}

function IconClock() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7V12L15 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function IconBolt() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M13 3L4 14H12L11 21L20 10H12L13 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M12 3L4 6V12C4 17 8 20 12 21C16 20 20 17 20 12V6L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 12L11 14L15 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M3 10H21M8 3V7M16 3V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="2" />
      <path d="M3 20C3 16 6 14 9 14C12 14 15 16 15 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="17" cy="9" r="2" stroke="currentColor" strokeWidth="2" />
      <path d="M21 18C21 15 19 13 17 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M12 3L14.5 9L21 9.5L16 14L17.5 20.5L12 17L6.5 20.5L8 14L3 9.5L9.5 9L12 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
