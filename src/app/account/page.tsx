import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { orders, orderItems } from "@/lib/db/schema";
import Navbar from "@/components/navbar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function formatPrice(price: string | number) {
  return `PKR ${Number(price).toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date: Date) {
  return new Date(date).toLocaleString("en-PK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  });
}

export default async function AccountPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "user") {
    redirect("/");
  }

  const user = session.user;

  // RETRIEVE CUSTOMER ORDERS

  const customerOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));

  const orderIds = customerOrders.map(
    (order) => order.id
  );

  const customerItems =
    orderIds.length > 0
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
      : [];

  const completeOrders = customerOrders.map(
    (order) => ({
      ...order,
      items: customerItems.filter(
        (item) => item.orderId === order.id
      ),
    })
  );

  // ORDER STATISTICS

  const totalOrders = completeOrders.length;

  const pendingOrders = completeOrders.filter(
    (order) => order.status === "pending"
  ).length;

  const completedOrders = completeOrders.filter(
    (order) => order.status === "completed"
  ).length;

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      <Navbar />

      {/* PAGE HEADER */}

      <section className="border-b border-white/10 bg-[#17171C] px-6 py-20 text-center">

        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">
          Your Dining Journey
        </p>

        <h1 className="font-serif text-5xl sm:text-7xl">
          My{" "}
          <span className="italic text-[#E0A15C]">
            Account
          </span>
        </h1>

        <p className="mt-5 text-sm text-[#BCAF9F]">
          Welcome to your personal space at Velvet & Flame.
        </p>

        <div className="mx-auto mt-8 h-px w-20 bg-[#C46A36]" />

      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">

        {/* CUSTOMER PROFILE */}

        <div className="border border-[#C46A36]/30 bg-[#17171C] p-7 sm:p-10">

          <div className="flex flex-wrap items-center gap-6">

            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#C46A36] bg-[#0B0B0E] font-serif text-4xl text-[#E0A15C]">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div>

              <p className="mb-2 text-xs uppercase tracking-widest text-[#E0A15C]">
                Customer Account
              </p>

              <h2 className="font-serif text-4xl">
                Welcome, {user.name}
              </h2>

              <p className="mt-2 text-sm text-[#BCAF9F]">
                Your personal dining experience awaits.
              </p>

            </div>

          </div>

          <div className="mt-9 grid gap-8 border-t border-white/10 pt-9 sm:grid-cols-2">

            <div>
              <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                Full Name
              </p>

              <p className="text-lg">
                {user.name}
              </p>
            </div>

            <div>
              <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                Email Address
              </p>

              <p className="break-all text-lg">
                {user.email}
              </p>
            </div>

            <div>
              <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                Account Type
              </p>

              <span className="inline-block border border-[#C46A36]/50 px-4 py-2 text-xs uppercase tracking-widest text-[#E0A15C]">
                Customer
              </span>
            </div>

            <div>
              <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                Member Since
              </p>

              <p className="text-lg">
                {new Date(user.createdAt).toLocaleDateString(
                  "en-PK",
                  {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Asia/Karachi",
                  }
                )}
              </p>
            </div>

          </div>

        </div>

        {/* ORDER STATISTICS */}

        <div className="mt-8 grid gap-5 sm:grid-cols-3">

          <div className="border border-white/10 bg-[#17171C] p-7">

            <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
              Total Orders
            </p>

            <p className="mt-4 font-serif text-5xl text-[#E0A15C]">
              {totalOrders}
            </p>

          </div>

          <div className="border border-amber-500/20 bg-[#17171C] p-7">

            <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
              Pending Orders
            </p>

            <p className="mt-4 font-serif text-5xl text-amber-300">
              {pendingOrders}
            </p>

          </div>

          <div className="border border-green-500/20 bg-[#17171C] p-7">

            <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
              Completed Orders
            </p>

            <p className="mt-4 font-serif text-5xl text-green-300">
              {completedOrders}
            </p>

          </div>

        </div>

        {/* ORDER HISTORY HEADER */}

        <div className="mb-8 mt-20 flex flex-wrap items-end justify-between gap-5">

          <div>

            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#E0A15C]">
              Your Culinary Journey
            </p>

            <h2 className="font-serif text-5xl">
              My Orders
            </h2>

            <p className="mt-4 text-sm text-[#BCAF9F]">
              Review your order history and current order status.
            </p>

          </div>

          <Link
            href="/menu"
            className="bg-[#C46A36] px-6 py-4 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-[#A85329]"
          >
            Order Again
          </Link>

        </div>

        {/* EMPTY ORDER HISTORY */}

        {completeOrders.length === 0 ? (

          <div className="border border-white/10 bg-[#17171C] px-6 py-16 text-center">

            <h3 className="font-serif text-4xl">
              No Orders Yet
            </h3>

            <p className="mt-4 text-sm text-[#BCAF9F]">
              Your dining journey begins with your first order.
            </p>

            <Link
              href="/menu"
              className="mt-7 inline-block border border-[#C46A36] px-7 py-4 text-xs uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
            >
              Explore Our Menu
            </Link>

          </div>

        ) : (

          <div className="space-y-7">

            {completeOrders.map((order) => (

              <article
                key={order.id}
                className="border border-white/10 bg-[#17171C]"
              >

                {/* ORDER HEADER */}

                <div className="flex flex-wrap items-center justify-between gap-5 border-b border-white/10 p-6 sm:p-8">

                  <div className="min-w-0">

                    <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                      Order Reference
                    </p>

                    <p className="break-all text-sm font-semibold text-[#E0A15C]">
                      {order.id}
                    </p>

                    <p className="mt-3 text-xs text-[#BCAF9F]">
                      {formatDate(order.createdAt)}
                    </p>

                  </div>

                  <span
                    className={`border px-4 py-2 text-xs font-semibold uppercase tracking-widest ${
                      order.status === "completed"
                        ? "border-green-500/30 bg-green-500/10 text-green-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {order.status}
                  </span>

                </div>

                {/* ORDER ITEMS */}

                <div className="p-6 sm:p-8">

                  <p className="mb-6 text-xs uppercase tracking-widest text-[#BCAF9F]">
                    Ordered Dishes
                  </p>

                  <div className="space-y-5">

                    {order.items.map((item) => (

                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5"
                      >

                        <div>

                          <h4 className="font-serif text-2xl">
                            {item.dishName}
                          </h4>

                          <p className="mt-2 text-xs text-[#BCAF9F]">
                            {formatPrice(item.unitPrice)}
                            {" × "}
                            {item.quantity}
                          </p>

                        </div>

                        <p className="font-semibold text-[#E0A15C]">
                          {formatPrice(item.subtotal)}
                        </p>

                      </div>

                    ))}

                  </div>

                  {/* ORDER TOTAL */}

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-4">

                    <span className="font-serif text-2xl">
                      Total Bill
                    </span>

                    <span className="text-2xl font-bold text-[#E0A15C]">
                      {formatPrice(order.totalAmount)}
                    </span>

                  </div>

                  {/* ORDER STATUS MESSAGE */}

                  <div className="mt-6 border border-white/10 bg-[#0B0B0E] p-4">

                    {order.status === "completed" ? (

                      <p className="text-sm leading-6 text-green-300">
                        Your order has been completed.
                        {order.completedAt
                          ? ` Completed on ${formatDate(
                              order.completedAt
                            )}.`
                          : ""}
                      </p>

                    ) : (

                      <p className="text-sm leading-6 text-amber-300">
                        Your order is pending. Our restaurant
                        team will update its status when completed.
                      </p>

                    )}

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

        {/* ACCOUNT SECURITY */}

        <div className="mt-12 border border-white/10 bg-[#17171C] p-8">

          <h3 className="font-serif text-3xl">
            Account Security
          </h3>

          <p className="mt-4 text-sm leading-7 text-[#BCAF9F]">
            Your account is authenticated using Better Auth.
          </p>

          <p className="mt-4 text-xs uppercase tracking-widest text-[#E0A15C]">
            Password settings coming soon.
          </p>

        </div>

        <div className="mt-10 text-center">

          <Link
            href="/"
            className="text-xs uppercase tracking-widest text-[#E0A15C] hover:text-white"
          >
            &larr; Back to Restaurant
          </Link>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="border-t border-white/10 bg-[#08080A] px-6 py-12 text-center">

        <h2 className="font-serif text-3xl tracking-widest">
          VELVET & FLAME
        </h2>

        <p className="mt-3 text-sm italic text-[#E0A15C]">
          The Art of Fire. The Taste of Luxury.
        </p>

        <p className="mt-7 text-xs text-[#888078]">
          &copy; {new Date().getFullYear()} Velvet & Flame.
          All rights reserved.
        </p>

      </footer>

    </main>
  );
}