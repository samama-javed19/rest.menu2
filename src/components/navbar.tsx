import Link from "next/link";
import AuthButtons from "@/components/auth-buttons";

export default function Navbar() {
  return (
    <header className="relative z-50 border-b border-white/10 bg-[#0B0B0E]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-6 py-5 lg:px-10">

        {/* RESTAURANT LOGO */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center border border-[#C46A36] font-serif text-xl font-bold text-[#E0A15C]">
            V&F
          </div>

          <div>
            <p className="font-serif text-xl tracking-widest text-[#F2E9DC]">
              VELVET & FLAME
            </p>

            <p className="text-[9px] uppercase tracking-[0.25em] text-[#E0A15C]">
              The Art of Fire
            </p>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-7 text-xs font-semibold uppercase tracking-widest text-[#F2E9DC] xl:flex">

          <Link href="/" className="transition hover:text-[#E0A15C]">
            Home
          </Link>

          <Link href="/menu" className="transition hover:text-[#E0A15C]">
            Menu
          </Link>

          <Link href="/#about" className="transition hover:text-[#E0A15C]">
            About
          </Link>

          <Link href="/#contact" className="transition hover:text-[#E0A15C]">
            Contact
          </Link>

        </nav>

        {/* DESKTOP AUTHENTICATION */}
        <div className="hidden xl:block">
          <AuthButtons />
        </div>

        {/* MOBILE NAVIGATION */}
        <details className="relative xl:hidden">

          <summary className="flex cursor-pointer list-none items-center gap-3 border border-[#C46A36] px-4 py-3 text-xs uppercase tracking-widest text-[#E0A15C] [&::-webkit-details-marker]:hidden">

            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>

            Menu

          </summary>

          <div className="absolute right-0 top-full z-50 mt-3 w-64 border border-[#C46A36]/30 bg-[#17171C] p-6 shadow-2xl">

            <nav className="flex flex-col gap-6 text-xs font-semibold uppercase tracking-widest text-[#F2E9DC]">

              <Link href="/">Home</Link>

              <Link href="/menu">Our Menu</Link>

              <Link href="/#about">About</Link>

              <Link href="/#contact">Contact</Link>

            </nav>

            <div className="mt-6 border-t border-white/10 pt-6">
              <AuthButtons />
            </div>

          </div>

        </details>

      </div>
    </header>
  );
}