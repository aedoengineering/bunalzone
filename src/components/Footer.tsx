import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)] relative z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <Image
              src="/logo.png"
              alt="Bunal Zone"
              width={36}
              height={36}
              className="rounded-lg"
            />
            <span className="font-bold tracking-tight text-lg">
              Bunal<span className="text-[var(--brand)]">.</span>Zone
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] max-w-sm">
            The home of pickleball in your city. Premium courts, transparent
            pricing, and the easiest booking flow on the internet.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-3">Play</h4>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li><Link href="/book" className="hover:text-white">Book a court</Link></li>
            <li><Link href="/my-bookings" className="hover:text-white">My bookings</Link></li>
            <li><Link href="/#pricing" className="hover:text-white">Pricing</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold mb-3">Company</h4>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li><Link href="/#about" className="hover:text-white">About</Link></li>
            <li><Link href="/#faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/#contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>© {new Date().getFullYear()} Bunal Zone. All rights reserved.</span>
          <span className="flex gap-4">
            <Link href="#" className="hover:text-white">Privacy</Link>
            <Link href="#" className="hover:text-white">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
