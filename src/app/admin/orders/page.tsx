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
import AdminSidebar from "@/components/admin-sidebar";
import { useSession } from "@/lib/auth-client";

// ==========================================
// TYPES
// ==========================================

type OrderItem = {
  id: number;
  menuItemId: number | null;
  dishName: string;
  unitPrice: string;
  quantity: number;
  subtotal: string;
};

type CustomerOrder = {
  id: string;
  customerName: string;
  customerEmail?: string;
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
  completedRevenue: string;
};

const emptyStatistics: Statistics = {
  total: 0,
  pending: 0,
  completed: 0,
  completedRevenue: "0.00",
};

const inputStyle =
  "w-full border border-white/15 bg-[#0B0B0E] px-4 py-3 text-sm text-[#F2E9DC] outline-none focus:border-[#C46A36] placeholder:text-[#81776F]";

// ==========================================
// FORMATTERS
// ==========================================

function formatPrice(price: number | string) {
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
// ORDER MANAGEMENT PAGE
// ==========================================

export default function AdminOrdersPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
    error: sessionError,
  } = useSession();

  const user = session?.user as
    | {
        role?: string;
        banned?: boolean;
      }
    | undefined;

  const isAdmin =
    user?.role === "admin" && !user.banned;

  const [orders, setOrders] =
    useState<CustomerOrder[]>([]);

  const [statistics, setStatistics] =
    useState<Statistics>(emptyStatistics);

  const [loading, setLoading] = useState(true);

  const [completingId, setCompletingId] =
    useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [expandedOrders, setExpandedOrders] =
    useState<string[]>([]);

  // ==========================================
  // ADMIN ACCESS CHECK
  // ==========================================

  useEffect(() => {
    if (isPending || sessionError) return;

    if (!session?.user) {
      router.replace("/admin/login");
      return;
    }

    if (!isAdmin) {
      router.replace("/");
    }
  }, [
    session,
    isPending,
    sessionError,
    isAdmin,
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
        router.replace("/admin/login");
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
      setStatistics(data.statistics);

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
    if (!isPending && isAdmin) {
      loadOrders();
    }
  }, [isPending, isAdmin, loadOrders]);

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
        order.customerName.toLowerCase().includes(query) ||
        (order.customerEmail || "")
          .toLowerCase()
          .includes(query) ||
        order.items.some((item) =>
          item.dishName.toLowerCase().includes(query)
        );

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  // ==========================================
  // EXPAND ORDER DETAILS
  // ==========================================

  function toggleOrder(id: string) {
    setExpandedOrders((previous) =>
      previous.includes(id)
        ? previous.filter(
            (orderId) => orderId !== id
          )
        : [...previous, id]
    );
  }

  // ==========================================
  // MARK ORDER AS COMPLETED
  // ==========================================

  async function completeOrder(
    order: CustomerOrder
  ) {
    if (
      completingId ||
      order.status !== "pending"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Mark order #${order.id
        .slice(0, 8)
        .toUpperCase()} as completed? This action cannot be reversed.`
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
        router.replace("/admin/login");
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

  if (isPending || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] text-[#F2E9DC]">

        <div className="text-center">

          <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

          <p className="font-serif text-3xl">
            Verifying Administrator Access...
          </p>

        </div>

      </main>
    );
  }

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

      {/* ADMIN LAYOUT */}

      <div className="mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[250px_1fr]">

        {/* REUSABLE ADMIN SIDEBAR */}

        <AdminSidebar />

        {/* MAIN CONTENT */}

        <section className="min-w-0 p-6 sm:p-10">

          {/* PAGE HEADING */}

          <div className="mb-10 flex flex-wrap items-end justify-between gap-5">

            <div>

              <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
                Restaurant Operations
              </p>

              <h2 className="font-serif text-5xl sm:text-6xl">

                Order{" "}

                <span className="italic text-[#E0A15C]">
                  Management
                </span>

              </h2>

              <p className="mt-4 text-sm text-[#BCAF9F]">
                Monitor customer orders and manage
                their completion status.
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

          {/* STATISTICS CARDS */}

          <div className="mb-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

            {[
              {
                label: "Total Orders",
                value: statistics.total,
                color: "text-[#E0A15C]",
              },
              {
                label: "Pending Orders",
                value: statistics.pending,
                color: "text-amber-300",
              },
              {
                label: "Completed Orders",
                value: statistics.completed,
                color: "text-green-300",
              },
              {
                label: "Completed Order Value",
                value: formatPrice(
                  statistics.completedRevenue
                ),
                color: "text-[#E0A15C]",
              },
            ].map((stat) => (

              <article
                key={stat.label}
                className="border border-white/10 bg-[#17171C] p-6"
              >

                <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                  {stat.label}
                </p>

                <p className={`mt-5 font-serif text-4xl ${stat.color}`}>
                  {stat.value}
                </p>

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

          <div className="mb-8 grid gap-4 border border-white/10 bg-[#17171C] p-5 md:grid-cols-[1fr_220px]">

            <input
              type="search"
              aria-label="Search customer orders"
              placeholder="Search order ID, customer or dish..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className={inputStyle}
            />

            <select
              aria-label="Filter orders by status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className={inputStyle}
            >

              <option value="all">
                All Orders
              </option>

              <option value="pending">
                Pending Orders
              </option>

              <option value="completed">
                Completed Orders
              </option>

            </select>

          </div>

          {/* ORDER LIST */}

          {loading ? (

            <div className="py-24 text-center">

              <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

              <p className="font-serif text-3xl">
                Loading Customer Orders...
              </p>

            </div>

          ) : (

            <>

              <p className="mb-6 text-sm text-[#BCAF9F]">
                Showing {filteredOrders.length} of{" "}
                {orders.length} orders
              </p>

              {filteredOrders.length === 0 ? (

                <div className="border border-white/10 bg-[#17171C] px-6 py-20 text-center">

                  <h3 className="font-serif text-4xl">
                    No Orders Found
                  </h3>

                  <p className="mt-4 text-sm text-[#BCAF9F]">
                    No customer orders match your
                    current search or filter.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                    }}
                    className="mt-6 border border-[#C46A36] px-6 py-3 text-xs uppercase tracking-widest text-[#E0A15C]"
                  >
                    Clear Filters
                  </button>

                </div>

              ) : (

                <div className="space-y-6">

                  {filteredOrders.map((order) => {

                    const isExpanded =
                      expandedOrders.includes(order.id);

                    return (

                      <article
                        key={order.id}
                        className="border border-white/10 bg-[#17171C]"
                      >

                        {/* ORDER HEADER */}

                        <div className="flex flex-wrap items-start justify-between gap-5 border-b border-white/10 p-6">

                          <div className="min-w-0">

                            <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                              Order Reference
                            </p>

                            <h3 className="font-serif text-3xl text-[#E0A15C]">

                              #{order.id
                                .slice(0, 8)
                                .toUpperCase()}

                            </h3>

                            <p className="mt-2 break-all text-[11px] text-[#BCAF9F]">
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

                        {/* CUSTOMER INFORMATION */}

                        <div className="grid gap-6 p-6 md:grid-cols-3">

                          <div>

                            <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                              Customer
                            </p>

                            <p className="font-semibold">
                              {order.customerName}
                            </p>

                            <p className="mt-2 break-all text-xs text-[#BCAF9F]">
                              {order.customerEmail}
                            </p>

                          </div>

                          <div>

                            <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                              Total Items
                            </p>

                            <p className="font-serif text-3xl">
                              {order.totalItems}
                            </p>

                          </div>

                          <div>

                            <p className="mb-2 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                              Total Amount
                            </p>

                            <p className="font-serif text-3xl text-[#E0A15C]">
                              {formatPrice(
                                order.totalAmount
                              )}
                            </p>

                          </div>

                        </div>

                        {/* EXPANDED ORDER DETAILS */}

                        {isExpanded && (

                          <div className="border-t border-white/10 bg-[#0B0B0E] p-6">

                            <h4 className="mb-6 font-serif text-3xl">
                              Ordered Dishes
                            </h4>

                            <div className="overflow-x-auto">

                              <table className="w-full min-w-[500px] text-left">

                                <thead>

                                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-widest text-[#BCAF9F]">

                                    <th className="pb-4 pr-4">
                                      Dish
                                    </th>

                                    <th className="pb-4 pr-4">
                                      Unit Price
                                    </th>

                                    <th className="pb-4 pr-4">
                                      Quantity
                                    </th>

                                    <th className="pb-4 text-right">
                                      Subtotal
                                    </th>

                                  </tr>

                                </thead>

                                <tbody>

                                  {order.items.map((item) => (

                                    <tr
                                      key={item.id}
                                      className="border-b border-white/10 text-sm"
                                    >

                                      <td className="py-5 pr-4">
                                        {item.dishName}
                                      </td>

                                      <td className="whitespace-nowrap py-5 pr-4 text-[#BCAF9F]">

                                        {formatPrice(
                                          item.unitPrice
                                        )}

                                      </td>

                                      <td className="py-5 pr-4">
                                        {item.quantity}
                                      </td>

                                      <td className="whitespace-nowrap py-5 text-right font-semibold text-[#E0A15C]">

                                        {formatPrice(
                                          item.subtotal
                                        )}

                                      </td>

                                    </tr>

                                  ))}

                                </tbody>

                              </table>

                            </div>

                            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

                              <span className="font-serif text-2xl">
                                Total Bill
                              </span>

                              <span className="text-2xl font-bold text-[#E0A15C]">

                                {formatPrice(
                                  order.totalAmount
                                )}

                              </span>

                            </div>

                          </div>

                        )}

                        {/* ORDER ACTIONS */}

                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-6">

                          <button
                            type="button"
                            onClick={() =>
                              toggleOrder(order.id)
                            }
                            aria-expanded={isExpanded}
                            className="border border-[#C46A36]/50 px-5 py-3 text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
                          >

                            {isExpanded
                              ? "Hide Details"
                              : "View Order Details"}

                          </button>

                          {order.status === "pending" ? (

                            <button
                              type="button"
                              disabled={
                                completingId !== null
                              }
                              onClick={() =>
                                completeOrder(order)
                              }
                              className="bg-[#C46A36] px-6 py-3 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
                            >

                              {completingId === order.id
                                ? "Completing..."
                                : "Mark as Completed"}

                            </button>

                          ) : (

                            <div className="text-right">

                              <p className="text-xs font-semibold uppercase tracking-widest text-green-300">
                                Completed
                              </p>

                              {order.completedAt && (

                                <p className="mt-2 text-xs text-[#BCAF9F]">

                                  {formatDate(
                                    order.completedAt
                                  )}

                                </p>

                              )}

                            </div>

                          )}

                        </div>

                      </article>

                    );
                  })}

                </div>

              )}

            </>

          )}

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