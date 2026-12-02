"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Navbar from "@/components/navbar";
import { useSession } from "@/lib/auth-client";
import { useCart } from "@/context/cart-context";

type OrderConfirmation = {
  id: string;
  totalAmount: string;
  status: string;
  totalItems: number;
};

export default function CartPage() {
  const router = useRouter();

  const { data: session, isPending, error } = useSession();

  const {
    items,
    totalItems,
    totalPrice,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [confirmation, setConfirmation] =
    useState<OrderConfirmation | null>(null);

  const submitting = useRef(false);

  // PROTECT CART PAGE

  useEffect(() => {
    if (!isPending && !error && !session?.user) {
      router.replace("/login");
    }
  }, [session, isPending, error, router]);

  // FORMAT PRICE

  function formatPrice(price: number | string) {
    return `PKR ${Number(price).toLocaleString("en-PK", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }

  // PLACE ORDER

  async function handlePlaceOrder() {
    if (submitting.current || placingOrder) return;

    setOrderError("");

    if (!session?.user) {
      router.push("/login");
      return;
    }

    if (items.length === 0) {
      setOrderError("Your shopping cart is empty.");
      return;
    }

    const confirmed = window.confirm(
      `Place your order for approximately ${formatPrice(totalPrice)}? Final prices are verified by the server.`
    );

    if (!confirmed) return;

    submitting.current = true;
    setPlacingOrder(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: items.map((item) => ({
            menuItemId: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setOrderError(
          data.message || "Unable to place your order."
        );
        return;
      }

      setConfirmation(data.order);
      clearCart();

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

    } catch {
      setOrderError(
        "We could not confirm your order. Check your order history before trying again."
      );
    } finally {
      submitting.current = false;
      setPlacingOrder(false);
    }
  }

  // SESSION ERROR

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] px-6 text-[#F2E9DC]">
        <div className="text-center">

          <h1 className="font-serif text-4xl">
            Unable to Verify Session
          </h1>

          <p className="mt-4 text-[#BCAF9F]">
            Please refresh the page and try again.
          </p>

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

  // SESSION LOADING

  if (isPending || !session?.user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] text-[#F2E9DC]">

        <div className="text-center">

          <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

          <p className="font-serif text-3xl">
            Preparing Your Cart...
          </p>

        </div>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      <Navbar />

      {/* ORDER CONFIRMATION */}

      {confirmation ? (

        <section className="mx-auto max-w-3xl px-6 py-20">

          <div className="border border-[#C46A36]/50 bg-[#17171C] p-8 text-center sm:p-14">

            <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full border border-green-500/40 bg-green-500/10">

              <svg
                width="45"
                height="45"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#86EFAC"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>

            </div>

            <p className="mb-4 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
              Thank You for Choosing Us
            </p>

            <h1 className="font-serif text-5xl sm:text-6xl">
              Order{" "}
              <span className="italic text-[#E0A15C]">
                Confirmed
              </span>
            </h1>

            <p className="mt-6 leading-8 text-[#BCAF9F]">
              Your order has been successfully received.
              Our team will prepare your selected dishes.
            </p>

            <div className="mt-9 border border-white/10 bg-[#0B0B0E] p-6 text-left">

              <div className="space-y-5">

                <div>
                  <p className="mb-2 text-xs uppercase tracking-widest text-[#BCAF9F]">
                    Order Reference
                  </p>

                  <p className="break-all text-sm font-semibold text-[#F2E9DC]">
                    {confirmation.id}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-5">

                  <span className="text-sm text-[#BCAF9F]">
                    Total Items
                  </span>

                  <span className="font-semibold">
                    {confirmation.totalItems}
                  </span>

                </div>

                <div className="flex items-center justify-between">

                  <span className="text-sm text-[#BCAF9F]">
                    Order Status
                  </span>

                  <span className="border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
                    {confirmation.status}
                  </span>

                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">

                  <span className="font-serif text-2xl">
                    Total Bill
                  </span>

                  <span className="text-2xl font-bold text-[#E0A15C]">
                    {formatPrice(confirmation.totalAmount)}
                  </span>

                </div>

              </div>

            </div>

            <div className="mt-9 flex flex-wrap justify-center gap-4">

              <Link
                href="/menu"
                className="bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329]"
              >
                Continue Exploring
              </Link>

              <Link
                href="/account"
                className="border border-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
              >
                My Account
              </Link>

            </div>

          </div>

        </section>

      ) : (

        <>

          {/* CART HEADER */}

          <section className="relative overflow-hidden border-b border-white/10 bg-[#17171C] px-6 py-20 text-center">

            <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-64 -translate-x-1/2 rounded-full bg-[#C46A36]/10 blur-3xl" />

            <div className="relative">

              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">
                Your Culinary Selection
              </p>

              <h1 className="font-serif text-6xl sm:text-7xl">
                Your{" "}
                <span className="italic text-[#E0A15C]">
                  Cart
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-[#BCAF9F]">
                Review your carefully selected dishes and
                prepare for an extraordinary dining experience.
              </p>

              <div className="mx-auto mt-8 h-px w-20 bg-[#C46A36]" />

            </div>

          </section>

          {/* CART CONTENT */}

          <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">

            {items.length === 0 ? (

              <div className="border border-white/10 bg-[#17171C] px-6 py-20 text-center">

                <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full border border-[#C46A36]/40 bg-[#0B0B0E]">

                  <svg
                    width="42"
                    height="42"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#E0A15C"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 7h12l2 14H4L6 7Z" />
                    <path d="M9 9V5a3 3 0 0 1 6 0v4" />
                  </svg>

                </div>

                <h2 className="font-serif text-5xl">
                  Your Cart is Empty
                </h2>

                <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#BCAF9F]">
                  Discover our signature dishes and add your
                  favourite flavours to your cart.
                </p>

                <Link
                  href="/menu"
                  className="mt-9 inline-block bg-[#C46A36] px-9 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329]"
                >
                  Explore Our Menu &rarr;
                </Link>

              </div>

            ) : (

              <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">

                {/* SELECTED ITEMS */}

                <div>

                  <div className="mb-7 flex flex-wrap items-center justify-between gap-4">

                    <div>

                      <h2 className="font-serif text-4xl">
                        Selected Dishes
                      </h2>

                      <p className="mt-2 text-sm text-[#BCAF9F]">
                        {totalItems} items in your cart
                      </p>

                    </div>

                    <button
                      type="button"
                      disabled={placingOrder}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Are you sure you want to empty your cart?"
                          )
                        ) {
                          clearCart();
                        }
                      }}
                      className="text-xs font-semibold uppercase tracking-widest text-red-300 disabled:opacity-40"
                    >
                      Clear Cart
                    </button>

                  </div>

                  <div className="space-y-5">

                    {items.map((item) => (

                      <article
                        key={item.id}
                        className="border border-white/10 bg-[#17171C] p-5 transition hover:border-[#C46A36]/50"
                      >

                        <div className="flex flex-col gap-6 sm:flex-row">

                          {/* DISH IMAGE */}

                          <div className="h-44 w-full shrink-0 overflow-hidden bg-[#25232A] sm:h-36 sm:w-36">

                            {item.image ? (

                              <div
                                role="img"
                                aria-label={item.name}
                                className="h-full w-full bg-cover bg-center"
                                style={{
                                  backgroundImage: `url("${item.image}")`,
                                }}
                              />

                            ) : (

                              <div className="flex h-full items-center justify-center font-serif text-3xl text-[#E0A15C]">
                                V&F
                              </div>

                            )}

                          </div>

                          {/* DISH DETAILS */}

                          <div className="flex flex-1 flex-col justify-between">

                            <div>

                              <p className="mb-2 text-[10px] uppercase tracking-widest text-[#E0A15C]">
                                {item.category}
                              </p>

                              <h3 className="font-serif text-3xl">
                                {item.name}
                              </h3>

                              <p className="mt-2 text-sm text-[#BCAF9F]">
                                {formatPrice(item.price)} per item
                              </p>

                            </div>

                            {/* QUANTITY CONTROLS */}

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-5">

                              <div className="flex items-center border border-white/15">

                                <button
                                  type="button"
                                  disabled={placingOrder}
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  onClick={() =>
                                    decreaseQuantity(item.id)
                                  }
                                  className="flex h-10 w-10 items-center justify-center text-xl text-[#E0A15C] hover:bg-[#C46A36] hover:text-white disabled:opacity-40"
                                >
                                  &minus;
                                </button>

                                <span className="flex h-10 min-w-12 items-center justify-center border-x border-white/15 px-3 text-sm font-semibold">
                                  {item.quantity}
                                </span>

                                <button
                                  type="button"
                                  disabled={
                                    placingOrder ||
                                    item.quantity >= 99
                                  }
                                  aria-label={`Increase quantity of ${item.name}`}
                                  onClick={() =>
                                    increaseQuantity(item.id)
                                  }
                                  className="flex h-10 w-10 items-center justify-center text-xl text-[#E0A15C] hover:bg-[#C46A36] hover:text-white disabled:opacity-40"
                                >
                                  +
                                </button>

                              </div>

                              <button
                                type="button"
                                disabled={placingOrder}
                                onClick={() =>
                                  removeFromCart(item.id)
                                }
                                className="text-xs text-red-300 hover:text-red-200 disabled:opacity-40"
                              >
                                Remove
                              </button>

                            </div>

                          </div>

                          {/* ITEM TOTAL */}

                          <div className="flex items-center justify-between border-t border-white/10 pt-4 sm:flex-col sm:items-end sm:justify-start sm:border-0 sm:pt-2">

                            <p className="text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                              Item Total
                            </p>

                            <p className="mt-1 whitespace-nowrap text-lg font-bold text-[#E0A15C]">
                              {formatPrice(
                                (Math.round(
                                  Number(item.price) * 100
                                ) *
                                  item.quantity) /
                                  100
                              )}
                            </p>

                          </div>

                        </div>

                      </article>

                    ))}

                  </div>

                  {!placingOrder && (
                    <Link
                      href="/menu"
                      className="mt-8 inline-block border border-[#C46A36] px-7 py-4 text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
                    >
                      &larr; Continue Shopping
                    </Link>
                  )}

                </div>

                {/* ORDER SUMMARY */}

                <aside className="border border-[#C46A36]/40 bg-[#17171C] p-7 lg:sticky lg:top-8">

                  <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#E0A15C]">
                    Your Selection
                  </p>

                  <h2 className="font-serif text-4xl">
                    Order Summary
                  </h2>

                  <div className="my-7 h-px bg-white/10" />

                  <div className="space-y-5">

                    <div className="flex items-center justify-between text-sm">

                      <span className="text-[#BCAF9F]">
                        Total Items
                      </span>

                      <span className="font-semibold">
                        {totalItems}
                      </span>

                    </div>

                    <div className="flex items-center justify-between text-sm">

                      <span className="text-[#BCAF9F]">
                        Subtotal
                      </span>

                      <span className="font-semibold">
                        {formatPrice(totalPrice)}
                      </span>

                    </div>

                  </div>

                  <div className="my-7 h-px bg-white/10" />

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <span className="font-serif text-2xl">
                      Total Bill
                    </span>

                    <span className="text-2xl font-bold text-[#E0A15C]">
                      {formatPrice(totalPrice)}
                    </span>

                  </div>

                  {/* CUSTOMER INFORMATION */}

                  <div className="mt-8 border border-white/10 bg-[#0B0B0E] p-4">

                    <p className="mb-3 text-[10px] uppercase tracking-widest text-[#E0A15C]">
                      Ordering As
                    </p>

                    <p className="font-semibold">
                      {session.user.name}
                    </p>

                    <p className="mt-1 break-all text-xs text-[#BCAF9F]">
                      {session.user.email}
                    </p>

                  </div>

                  {/* ORDER ERROR */}

                  {orderError && (

                    <div
                      role="alert"
                      className="mt-6 border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-300"
                    >
                      {orderError}
                    </div>

                  )}

                  {/* ACTIVE PLACE ORDER BUTTON */}

                  <button
                    type="button"
                    disabled={placingOrder || items.length === 0}
                    onClick={handlePlaceOrder}
                    className="mt-7 w-full bg-[#C46A36] px-6 py-4 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {placingOrder
                      ? "Placing Your Order..."
                      : "Place Order"}
                  </button>

                  <p className="mt-4 text-center text-xs leading-6 text-[#BCAF9F]">
                    Your order will be submitted directly to our
                    restaurant team.
                  </p>

                  <div className="mt-7 border-t border-white/10 pt-6 text-center">

                    <p className="font-serif text-xl italic text-[#E0A15C]">
                      Crafted with Passion.
                    </p>

                    <p className="mt-2 text-xs leading-6 text-[#BCAF9F]">
                      Every dish is prepared with care and
                      culinary excellence.
                    </p>

                  </div>

                </aside>

              </div>

            )}

          </section>

        </>

      )}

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