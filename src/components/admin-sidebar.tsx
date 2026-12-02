"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: "01",
  },
  {
    label: "Menu Management",
    href: "/admin/menu",
    icon: "02",
  },
  {
    label: "Order Management",
    href: "/admin/orders",
    icon: "03",
  },
  {
    label: "Staff Management",
    href: "/admin/staff",
    icon: "04",
  },
  {
    label: "Account Settings",
    href: "/admin/settings",
    icon: "05",
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-b border-white/10 bg-[#17171C] p-6 lg:border-b-0 lg:border-r">

      <p className="mb-6 text-[10px] uppercase tracking-[0.25em] text-[#BCAF9F]">
        Management Console
      </p>

      <nav
        aria-label="Administrator navigation"
        className="flex flex-col gap-3"
      >

        {navigation.map((item) => {
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 border-l-2 px-4 py-4 text-sm transition ${
                isActive
                  ? "border-[#C46A36] bg-[#C46A36]/15 font-semibold text-[#E0A15C]"
                  : "border-transparent text-[#BCAF9F] hover:bg-white/5 hover:text-[#E0A15C]"
              }`}
            >

              <span className="font-serif text-sm text-[#C46A36]">
                {item.icon}
              </span>

              {item.label}

            </Link>
          );
        })}

      </nav>

      <div className="mt-10 border-t border-white/10 pt-6">

        <p className="mb-4 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
          Restaurant Portals
        </p>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="block px-4 py-3 text-sm text-[#BCAF9F] transition hover:text-[#E0A15C]"
        >
          View Restaurant &rarr;
        </Link>

        <Link
          href="/menu"
          target="_blank"
          rel="noopener noreferrer"
          className="block px-4 py-3 text-sm text-[#BCAF9F] transition hover:text-[#E0A15C]"
        >
          View Public Menu &rarr;
        </Link>

      </div>

      <div className="mt-10 border border-[#C46A36]/30 bg-[#0B0B0E] p-5">

        <p className="text-[10px] uppercase tracking-widest text-[#E0A15C]">
          Authorised Access
        </p>

        <p className="mt-3 text-sm font-semibold text-[#F2E9DC]">
          Administrator Portal
        </p>

        <p className="mt-3 text-xs leading-6 text-[#BCAF9F]">
          Restricted restaurant management workspace.
        </p>

        <p className="mt-4 text-[10px] text-green-300">
          Protected by Better Auth
        </p>

      </div>

    </aside>
  );
}