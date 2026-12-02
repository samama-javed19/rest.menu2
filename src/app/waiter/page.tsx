"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import AuthButtons from "@/components/auth-buttons";
import { useSession } from "@/lib/auth-client";

// ==========================================
// TYPES
// ==========================================

type OrderItem = {
  id: number;
  dishName: string;
  unitPrice: string;
  quantity: number;
  subtotal: string;
};

type CustomerOrder = {
  id: string;
  customerName: string;
  totalAmount: string;
  status: "pending" | "completed";
  createdAt: string;
  completedAt: string | null;
  totalItems: number;
  items: OrderItem[];
};

type Statistics = {
  total: number;
  pending: number;
  completed: number;
};

// ==========================================
// FORMATTERS
// ==========================================

function formatPrice(price: string) {
  return `PKR ${Number(price).toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  });
}

// ==========================================
// WAITER DASHBOARD
// ==========================================

export default function WaiterDashboard() {
  const router = useRouter();

  const {
    data: session,
    isPending,
    error: sessionError,
  } = useSession();

  const user = session?.user as
    | {
        name: string;
        email: string;
        role?: string;
        banned?: boolean;
      }
    | undefined;

  const isWaiter =
    user?.role === "waiter" && !user.banned;

  const [orders, setOrders] =
    useState<CustomerOrder[]>([]);

  const [statistics, setStatistics] =
    useState<Statistics>({
      total: 0,
      pending: 0,
      completed: 0,
    });

  const [loading, setLoading] = useState(true);

  const [completingId, setCompletingId] =
    useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("pending");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // VERIFY WAITER ACCESS
  // ==========================================

  useEffect(() => {
    if (isPending || sessionError) return;

    if (!session?.user) {
      router.replace("/waiter/login");
      return;
    }

    if (!isWaiter) {
      router.replace("/");
    }
  }, [
    session,
    isPending,
    sessionError,
    isWaiter,
    router,
  ]);

  // ==========================================
  // RETRIEVE CUSTOMER ORDERS
  // ==========================================

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/orders",
        {
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/waiter/login");
        return;
      }

      if (response.status === 403) {
        router.replace("/");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to retrieve orders."
        );
      }

      setOrders(data.orders);

      setStatistics({
        total: data.statistics.total,
        pending: data.statistics.pending,
        completed: data.statistics.completed,
      });

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve customer orders."
      );

    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!isPending && isWaiter) {
      loadOrders();
    }
  }, [isPending, isWaiter, loadOrders]);

  // ==========================================
  // SUCCESS MESSAGE TIMER
  // ==========================================

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
      setSuccess("");
    }, 5000);

    return () => clearTimeout(timer);
  }, [success]);

  // ==========================================
  // SEARCH AND FILTER ORDERS
  // ==========================================

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" ||
        order.status === statusFilter;

      const matchesSearch =
        order.id.toLowerCase().includes(query) ||
        order.customerName
          .toLowerCase()
          .includes(query) ||
        order.items.some((item) =>
          item.dishName
            .toLowerCase()
            .includes(query)
        );

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  // ==========================================
  // MARK ORDER AS COMPLETED
  // ==========================================

  async function completeOrder(order: CustomerOrder) {
    if (
      completingId ||
      order.status !== "pending"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Mark order #${order.id
        .slice(0, 8)
        .toUpperCase()} as completed?`
    );

    if (!confirmed) return;

    setCompletingId(order.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/orders/${order.id}`,
        {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            status: "completed",
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/waiter/login");
        return;
      }

      if (response.status === 403) {
        router.replace("/");
        return;
      }

      const data = await response.json();

      if (response.status === 409) {
        await loadOrders();

        setError(
          "This order has already been completed. The order list has been refreshed."
        );

        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to complete order."
        );
      }

      setSuccess(
        `Order #${order.id
          .slice(0, 8)
          .toUpperCase()} completed successfully.`
      );

      await loadOrders();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete order."
      );

    } finally {
      setCompletingId(null);
    }
  }

  // ==========================================
  // SESSION ERROR
  // ==========================================

  if (sessionError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] px-6 text-[#F2E9DC]">

        <div className="text-center">

          <h1 className="font-serif text-4xl">
            Unable to Verify Session
          </h1>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 bg-[#C46A36] px-6 py-3 text-white"
          >
            Try Again
          </button>

        </div>

      </main>
    );
  }

  // ==========================================
  // SESSION LOADING
  // ==========================================

  if (isPending || !isWaiter) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] text-[#F2E9DC]">

        <div className="text-center">

          <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

          <p className="font-serif text-3xl">
            Verifying Staff Access...
          </p>

        </div>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      {/* WAITER HEADER */}

      <header className="border-b border-white/10 bg-[#17171C] px-6 py-5">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5">

          <Link
            href="/waiter"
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
                Staff Service Portal
              </p>

            </div>

          </Link>

          <AuthButtons />

        </div>

      </header>

      {/* MAIN CONTENT */}

      <section className="mx-auto max-w-7xl px-6 py-10 sm:py-14">

        {/* DASHBOARD HEADING */}

        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">

          <div>

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
              Restaurant Service Operations
            </p>

            <h2 className="font-serif text-5xl sm:text-6xl">
              Waiter{" "}
              <span className="italic text-[#E0A15C]">
                Dashboard
              </span>
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#BCAF9F]">
              Welcome, {user?.name}. Review incoming
              customer orders and complete them when
              they have been served.
            </p>

          </div>

          <button
            type="button"
            onClick={loadOrders}
            disabled={
              loading || completingId !== null
            }
            className="border border-[#C46A36] px-6 py-4 text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white disabled:opacity-40"
          >
            {loading
              ? "Refreshing..."
              : "Refresh Orders"}
          </button>

        </div>

        {/* ORDER STATISTICS */}

        <div className="mb-10 grid gap-5 sm:grid-cols-3">

          {[
            {
              label: "Total Orders",
              value: statistics.total,
              color: "text-[#E0A15C]",
            },
            {
              label: "Awaiting Service",
              value: statistics.pending,
              color: "text-amber-300",
            },
            {
              label: "Completed Orders",
              value: statistics.completed,
              color: "text-green-300",
            },
          ].map((stat) => (

            <article
              key={stat.label}
              className="border border-white/10 bg-[#17171C] p-7"
            >

              <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                {stat.label}
              </p>

              <p className={`mt-5 font-serif text-5xl ${stat.color}`}>
                {stat.value}
              </p>

              <div className="mt-6 h-px w-12 bg-[#C46A36]" />

            </article>

          ))}

        </div>

        {/* SUCCESS MESSAGE */}

        {success && (

          <div
            role="status"
            className="mb-6 border border-green-500/30 bg-green-500/10 p-5 text-sm text-green-300"
          >
            {success}
          </div>

        )}

        {/* ERROR MESSAGE */}

        {error && (

          <div
            role="alert"
            className="mb-6 border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300"
          >
            {error}
          </div>

        )}

        {/* SEARCH AND FILTERS */}

        <div className="mb-8 grid gap-4 border border-white/10 bg-[#17171C] p-5 md:grid-cols-[1fr_240px]">

          <input
            type="search"
            aria-label="Search customer orders"
            placeholder="Search order reference, customer or dish..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none focus:border-[#C46A36] placeholder:text-[#81776F]"
          />

          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className="w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none focus:border-[#C46A36]"
          >

            <option value="pending">
              Pending Orders
            </option>

            <option value="completed">
              Completed Orders
            </option>

            <option value="all">
              All Orders
            </option>

          </select>

        </div>

        {/* ORDER QUEUE */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <h3 className="font-serif text-4xl">
            Service Queue
          </h3>

          <p className="text-xs text-[#BCAF9F]">
            {filteredOrders.length} orders displayed
          </p>

        </div>

        {loading ? (

          <div className="py-24 text-center">

            <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

            <p className="font-serif text-3xl">
              Loading Orders...
            </p>

          </div>

        ) : filteredOrders.length === 0 ? (

          <div className="border border-white/10 bg-[#17171C] px-6 py-20 text-center">

            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C46A36]/40 text-3xl text-[#E0A15C]">
              ✓
            </div>

            <h3 className="font-serif text-4xl">

              {statusFilter === "pending" &&
              !search.trim() &&
              !error
                ? "All Caught Up"
                : "No Orders Found"}

            </h3>

            <p className="mt-4 text-sm text-[#BCAF9F]">
              {error
                ? "Refresh the order list to try again."
                : "There are no orders matching your current selection."}
            </p>

            <button
              type="button"
              onClick={loadOrders}
              className="mt-7 border border-[#C46A36] px-6 py-3 text-xs uppercase tracking-widest text-[#E0A15C]"
            >
              Refresh Queue
            </button>

          </div>

        ) : (

          <div className="grid gap-6 lg:grid-cols-2">

            {filteredOrders.map((order) => (

              <article
                key={order.id}
                className="flex flex-col border border-white/10 bg-[#17171C]"
              >

                {/* ORDER HEADER */}

                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 p-6">

                  <div>

                    <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                      Order Reference
                    </p>

                    <h4 className="font-serif text-3xl text-[#E0A15C]">
                      #{order.id
                        .slice(0, 8)
                        .toUpperCase()}
                    </h4>

                    <p className="mt-3 text-xs text-[#BCAF9F]">
                      {formatDate(order.createdAt)}
                    </p>

                  </div>

                  <span
                    className={`border px-4 py-2 text-xs uppercase tracking-widest ${
                      order.status === "completed"
                        ? "border-green-500/30 bg-green-500/10 text-green-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {order.status}
                  </span>

                </div>

                {/* CUSTOMER DETAILS */}

                <div className="grid grid-cols-2 gap-5 border-b border-white/10 p-6">

                  <div>

                    <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                      Customer
                    </p>

                    <p className="font-semibold">
                      {order.customerName}
                    </p>

                  </div>

                  <div>

                    <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                      Total Items
                    </p>

                    <p className="font-serif text-2xl text-[#E0A15C]">
                      {order.totalItems}
                    </p>

                  </div>

                </div>

                {/* ORDERED DISHES */}

                <div className="flex-1 p-6">

                  <h5 className="mb-5 font-serif text-2xl">
                    Ordered Dishes
                  </h5>

                  <div className="space-y-4">

                    {order.items.map((item) => (

                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 border-b border-white/10 pb-4"
                      >

                        <div className="flex min-w-0 items-center gap-4">

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#C46A36]/40 bg-[#0B0B0E] font-bold text-[#E0A15C]">

                            {item.quantity}×

                          </div>

                          <div>

                            <p className="text-sm font-semibold">
                              {item.dishName}
                            </p>

                            <p className="mt-1 text-xs text-[#BCAF9F]">
                              {formatPrice(item.unitPrice)} each
                            </p>

                          </div>

                        </div>

                        <p className="shrink-0 text-sm font-semibold text-[#E0A15C]">
                          {formatPrice(item.subtotal)}
                        </p>

                      </div>

                    ))}

                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

                    <span className="font-serif text-2xl">
                      Total Bill
                    </span>

                    <span className="font-serif text-3xl text-[#E0A15C]">
                      {formatPrice(order.totalAmount)}
                    </span>

                  </div>

                </div>

                {/* ORDER COMPLETION */}

                <div className="border-t border-white/10 p-6">

                  {order.status === "pending" ? (

                    <button
                      type="button"
                      disabled={completingId !== null}
                      onClick={() =>
                        completeOrder(order)
                      }
                      className="w-full bg-[#C46A36] px-6 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      {completingId === order.id
                        ? "Completing Order..."
                        : "✓ Mark as Completed"}

                    </button>

                  ) : (

                    <div className="border border-green-500/30 bg-green-500/10 p-4 text-center">

                      <p className="text-sm font-semibold text-green-300">
                        ✓ Order Completed
                      </p>

                      {order.completedAt && (

                        <p className="mt-2 text-xs text-[#BCAF9F]">
                          {formatDate(order.completedAt)}
                        </p>

                      )}

                    </div>

                  )}

                </div>

              </article>

            ))}

          </div>

        )}

        {/* STAFF PERMISSION NOTICE */}

        <div className="mt-12 border border-[#C46A36]/30 bg-[#17171C] p-7">

          <div className="flex items-start gap-4">

            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#E0A15C"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>

            <div>

              <h3 className="font-serif text-2xl">
                Restricted Staff Access
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#BCAF9F]">
                Your account is authorised to view and
                complete customer orders. Menu management,
                staff management and other administrative
                operations are reserved for the restaurant
                administrator.
              </p>

            </div>

          </div>

        </div>

        {/* FOOTER */}

        <footer className="mt-12 border-t border-white/10 py-8 text-center text-xs text-[#888078]">

          &copy; {new Date().getFullYear()} Velvet & Flame.
          Staff Service Portal.

        </footer>

      </section>

    </main>
  );
}