import Link from "next/link";
import { desc } from "drizzle-orm";

import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/db";
import { menuItems, orders } from "@/lib/db/schema";
import { user } from "@/lib/db/auth-schema";

import AuthButtons from "@/components/auth-buttons";
import AdminSidebar from "@/components/admin-sidebar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ==========================================
// FORMAT PRICE
// ==========================================

function formatPrice(price: number | string) {
  return `PKR ${Number(price).toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export default async function AdminDashboard() {
  const administrator = await requireAdmin();

  const [allDishes, allOrders, allUsers] =
    await Promise.all([
      db.select().from(menuItems),

      db
        .select()
        .from(orders)
        .orderBy(desc(orders.createdAt)),

      db
        .select({
          id: user.id,
          role: user.role,
          banned: user.banned,
        })
        .from(user),
    ]);

  const pendingOrders = allOrders.filter(
    (order) => order.status === "pending"
  ).length;

  const completedOrders = allOrders.filter(
    (order) => order.status === "completed"
  ).length;

  const totalCustomers = allUsers.filter(
    (account) => account.role === "user"
  ).length;

  const totalWaiters = allUsers.filter(
    (account) => account.role === "waiter"
  ).length;

  const activeWaiters = allUsers.filter(
    (account) =>
      account.role === "waiter" && !account.banned
  ).length;

  const completedRevenue =
    allOrders
      .filter((order) => order.status === "completed")
      .reduce(
        (total, order) =>
          total +
          Math.round(Number(order.totalAmount) * 100),
        0
      ) / 100;

  const recentOrders = allOrders.slice(0, 5);

  // ==========================================
  // STATISTICS
  // ==========================================

  const statistics = [
    {
      label: "Menu Items",
      value: allDishes.length,
      color: "text-[#E0A15C]",
      href: "/admin/menu",
    },
    {
      label: "Total Orders",
      value: allOrders.length,
      color: "text-[#E0A15C]",
      href: "/admin/orders",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      color: "text-amber-300",
      href: "/admin/orders",
    },
    {
      label: "Completed Orders",
      value: completedOrders,
      color: "text-green-300",
      href: "/admin/orders",
    },
    {
      label: "Registered Customers",
      value: totalCustomers,
      color: "text-[#E0A15C]",
      href: null,
    },
    {
      label: "Waiter Accounts",
      value: totalWaiters,
      color: "text-[#E0A15C]",
      href: "/admin/staff",
    },
  ];

  // ==========================================
  // MANAGEMENT MODULES
  // ==========================================

  const modules = [
    {
      number: "01",
      title: "Menu Management",
      description:
        "Add new dishes, update prices, edit descriptions and control menu availability.",
      href: "/admin/menu",
      action: "Manage Menu",
    },
    {
      number: "02",
      title: "Order Management",
      description:
        "Review customer orders, inspect ordered dishes and mark orders as completed.",
      href: "/admin/orders",
      action: "Manage Orders",
    },
    {
      number: "03",
      title: "Staff Management",
      description:
        "Create waiter accounts, update staff details, reset passwords and manage account access.",
      href: "/admin/staff",
      action: "Manage Staff",
    },
    {
      number: "04",
      title: "Account Settings",
      description:
        "Review your administrator profile and securely update your account password.",
      href: "/admin/settings",
      action: "Manage Account",
    },
  ];

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      {/* ADMIN HEADER */}

      <header className="border-b border-white/10 bg-[#17171C] px-6 py-5">

        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-5">

          <Link
            href="/admin"
            className="flex items-center gap-4"
          >

            <div className="flex h-12 w-12 items-center justify-center border border-[#C46A36] font-serif text-xl text-[#E0A15C]">
              V&F
            </div>

            <div>

              <h1 className="font-serif text-2xl tracking-widest">
                VELVET & FLAME
              </h1>

              <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#E0A15C]">
                Administration Portal
              </p>

            </div>

          </Link>

          <AuthButtons />

        </div>

      </header>

      {/* DASHBOARD LAYOUT */}

      <div className="mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[250px_1fr]">

        {/* REUSABLE ADMIN SIDEBAR */}

        <AdminSidebar />

        {/* MAIN DASHBOARD CONTENT */}

        <section className="min-w-0 p-6 sm:p-10">

          {/* DASHBOARD HEADING */}

          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">

            <div>

              <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
                Restaurant Overview
              </p>

              <h2 className="font-serif text-5xl sm:text-6xl">

                Admin{" "}

                <span className="italic text-[#E0A15C]">
                  Dashboard
                </span>

              </h2>

              <p className="mt-4 text-sm leading-7 text-[#BCAF9F]">
                Welcome back, {administrator.name}.
                Manage your restaurant from one place.
              </p>

            </div>

            <Link
              href="/admin/orders"
              className="bg-[#C46A36] px-6 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329]"
            >
              View Incoming Orders
            </Link>

          </div>

          {/* STATISTICS CARDS */}

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            {statistics.map((stat) => {

              const content = (
                <>

                  <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                    {stat.label}
                  </p>

                  <p className={`mt-5 font-serif text-5xl ${stat.color}`}>
                    {stat.value}
                  </p>

                  <div className="mt-6 flex items-center justify-between">

                    <div className="h-px w-12 bg-[#C46A36]" />

                    {stat.href && (

                      <span className="text-xl text-[#E0A15C]">
                        &rarr;
                      </span>

                    )}

                  </div>

                </>
              );

              return stat.href ? (

                <Link
                  key={stat.label}
                  href={stat.href}
                  className="border border-white/10 bg-[#17171C] p-7 transition hover:border-[#C46A36]/60"
                >
                  {content}
                </Link>

              ) : (

                <article
                  key={stat.label}
                  className="border border-white/10 bg-[#17171C] p-7"
                >
                  {content}
                </article>

              );
            })}

          </div>

          {/* ADDITIONAL STATISTICS */}

          <div className="mt-6 grid gap-5 md:grid-cols-2">

            <div className="border border-[#C46A36]/40 bg-[#17171C] p-8">

              <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                Completed Order Value
              </p>

              <p className="mt-4 font-serif text-5xl text-[#E0A15C]">
                {formatPrice(completedRevenue)}
              </p>

              <p className="mt-3 text-sm text-[#BCAF9F]">
                Total value of completed customer orders.
              </p>

            </div>

            <Link
              href="/admin/staff"
              className="border border-white/10 bg-[#17171C] p-8 transition hover:border-[#C46A36]/60"
            >

              <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                Active Staff Members
              </p>

              <p className="mt-4 font-serif text-5xl text-green-300">
                {activeWaiters}
              </p>

              <p className="mt-3 text-sm text-[#BCAF9F]">
                Waiter accounts currently enabled.
              </p>

            </Link>

          </div>

          {/* MANAGEMENT MODULES */}

          <div className="mt-12">

            <p className="mb-3 text-xs uppercase tracking-widest text-[#E0A15C]">
              Quick Access
            </p>

            <h3 className="mb-7 font-serif text-4xl">
              Management Modules
            </h3>

            <div className="grid gap-5 md:grid-cols-2">

              {modules.map((module) => (

                <article
                  key={module.href}
                  className="flex flex-col border border-white/10 bg-[#17171C] p-7 transition hover:border-[#C46A36]/60"
                >

                  <p className="mb-5 font-serif text-4xl text-[#C46A36]">
                    {module.number}
                  </p>

                  <h4 className="font-serif text-3xl">
                    {module.title}
                  </h4>

                  <p className="mt-4 flex-1 text-sm leading-7 text-[#BCAF9F]">
                    {module.description}
                  </p>

                  <Link
                    href={module.href}
                    className="mt-7 border border-[#C46A36]/50 px-5 py-4 text-center text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
                  >
                    {module.action} &rarr;
                  </Link>

                </article>

              ))}

            </div>

          </div>

          {/* RECENT ORDERS */}

          <div className="mt-12 border border-white/10 bg-[#17171C]">

            <div className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 p-7">

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#E0A15C]">
                  Restaurant Activity
                </p>

                <h3 className="font-serif text-4xl">
                  Recent Orders
                </h3>

                <p className="mt-3 text-sm text-[#BCAF9F]">
                  Latest orders received from customers.
                </p>

              </div>

              <Link
                href="/admin/orders"
                className="border border-[#C46A36]/50 px-5 py-3 text-xs uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
              >
                View All Orders &rarr;
              </Link>

            </div>

            {recentOrders.length === 0 ? (

              <p className="p-10 text-center text-sm text-[#BCAF9F]">
                No customer orders have been received yet.
              </p>

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full min-w-[650px] text-left">

                  <thead className="border-b border-white/10 bg-[#0B0B0E]">

                    <tr className="text-[10px] uppercase tracking-widest text-[#BCAF9F]">

                      <th className="px-6 py-5">
                        Order
                      </th>

                      <th className="px-6 py-5">
                        Customer
                      </th>

                      <th className="px-6 py-5">
                        Total
                      </th>

                      <th className="px-6 py-5">
                        Status
                      </th>

                      <th className="px-6 py-5">
                        Date
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {recentOrders.map((order) => (

                      <tr
                        key={order.id}
                        className="border-b border-white/10 text-sm"
                      >

                        <td className="px-6 py-6 font-semibold text-[#E0A15C]">
                          #{order.id
                            .slice(0, 8)
                            .toUpperCase()}
                        </td>

                        <td className="px-6 py-6">
                          {order.customerName}
                        </td>

                        <td className="whitespace-nowrap px-6 py-6 font-semibold">
                          {formatPrice(order.totalAmount)}
                        </td>

                        <td className="px-6 py-6">

                          <span
                            className={`inline-block border px-3 py-2 text-[10px] font-semibold uppercase tracking-wider ${
                              order.status === "completed"
                                ? "border-green-500/30 bg-green-500/10 text-green-300"
                                : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                            }`}
                          >
                            {order.status}
                          </span>

                        </td>

                        <td className="whitespace-nowrap px-6 py-6 text-xs text-[#BCAF9F]">

                          {new Date(
                            order.createdAt
                          ).toLocaleDateString("en-PK", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Asia/Karachi",
                          })}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </div>

          {/* FOOTER */}

          <footer className="mt-12 border-t border-white/10 py-8 text-center text-xs text-[#888078]">

            &copy; {new Date().getFullYear()} Velvet & Flame.
            Administration Portal.

          </footer>

        </section>

      </div>

    </main>
  );
}