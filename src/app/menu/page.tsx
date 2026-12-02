"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import Navbar from "@/components/navbar";
import { useSession } from "@/lib/auth-client";
import { useCart } from "@/context/cart-context";

// ==========================================
// TYPES
// ==========================================

type Dish = {
  id: number;
  name: string;
  description: string;
  price: number | string;
  image: string | null;
  featured: boolean;
  category: string;
};

// ==========================================
// PRICE FORMATTER
// ==========================================

function formatPrice(price: number | string) {
  return `PKR ${Number(price).toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
}

// ==========================================
// PUBLIC MENU PAGE
// ==========================================

export default function MenuPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
    error: sessionError,
  } = useSession();

  const {
    items,
    addToCart,
    totalItems,
    totalPrice,
    canOrder,
  } = useCart();

  const [dishes, setDishes] =
    useState<Dish[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [activeCategory, setActiveCategory] =
    useState("All");

  const [notification, setNotification] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  const user = session?.user as
    | {
        id: string;
        role?: string;
        banned?: boolean;
      }
    | undefined;

  const isGuest =
    !isPending &&
    !sessionError &&
    !user;

  const isStaff =
    user?.role === "admin" ||
    user?.role === "waiter";

  // ==========================================
  // LOAD MENU FROM DATABASE
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadMenu() {
      try {
        const response = await fetch(
          "/api/menu",
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message ||
              "Unable to load restaurant menu."
          );
        }

        if (!controller.signal.aborted) {
          setDishes(data.dishes);
          setError("");
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to retrieve menu."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMenu();

    return () => controller.abort();
  }, [reloadKey]);

  // ==========================================
  // NOTIFICATION TIMER
  // ==========================================

  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [notification]);

  // ==========================================
  // MENU CATEGORIES
  // ==========================================

  const categories = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(
          dishes.map((dish) => dish.category)
        )
      ),
    ];
  }, [dishes]);

  // ==========================================
  // SEARCH AND CATEGORY FILTER
  // ==========================================

  const filteredDishes = useMemo(() => {
    const query = search.trim().toLowerCase();

    return dishes.filter((dish) => {
      const matchesCategory =
        activeCategory === "All" ||
        dish.category === activeCategory;

      const matchesSearch =
        dish.name.toLowerCase().includes(query) ||
        dish.description
          .toLowerCase()
          .includes(query) ||
        dish.category
          .toLowerCase()
          .includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [dishes, activeCategory, search]);

  // ==========================================
  // ADD DISH TO CUSTOMER CART
  // ==========================================

  function handleAddToCart(dish: Dish) {
    if (isPending || sessionError) return;

    if (isGuest) {
      router.push("/login");
      return;
    }

    if (!canOrder) {
      return;
    }

    const existingItem = items.find(
      (item) => item.id === dish.id
    );

    if (
      existingItem &&
      existingItem.quantity >= 99
    ) {
      setNotification(
        "Maximum quantity reached for this dish."
      );

      return;
    }

    addToCart({
      id: dish.id,
      name: dish.name,
      price: Number(dish.price),
      image: dish.image,
      category: dish.category,
    });

    setNotification(
      `${dish.name} added to your cart.`
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      <Navbar />

      {/* =====================================
          MENU HERO
      ===================================== */}

      <section className="relative overflow-hidden border-b border-[#C46A36]/20 bg-[#17171C]">

        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1800&q=85')",
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0E]/30 to-[#0B0B0E]" />

        <div className="relative mx-auto max-w-7xl px-6 py-24 text-center sm:py-32">

          <p className="mb-6 text-xs uppercase tracking-[0.4em] text-[#E0A15C]">
            A Celebration of Flavour
          </p>

          <h1 className="font-serif text-6xl sm:text-8xl">

            Our{" "}

            <span className="italic text-[#E0A15C]">
              Menu
            </span>

          </h1>

          <div className="mx-auto my-7 h-px w-24 bg-[#C46A36]" />

          <p className="mx-auto max-w-2xl text-sm leading-8 text-[#BCAF9F] sm:text-base">
            Discover exceptional Pakistani cuisine,
            carefully prepared with authentic spices,
            fresh ingredients and the signature warmth
            of Velvet & Flame.
          </p>

        </div>

      </section>

      {/* =====================================
          MENU CONTENT
      ===================================== */}

      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-20">

        {/* STAFF NOTICE */}

        {!isPending && isStaff && (

          <div className="mb-8 flex flex-wrap items-center justify-between gap-5 border border-[#C46A36]/30 bg-[#17171C] p-5">

            <div>

              <p className="text-sm font-semibold text-[#E0A15C]">
                Staff Viewing Mode
              </p>

              <p className="mt-2 text-xs leading-6 text-[#BCAF9F]">
                You can browse the restaurant menu.
                Ordering is reserved for customer accounts.
              </p>

            </div>

            <Link
              href={
                user?.role === "admin"
                  ? "/admin"
                  : "/waiter"
              }
              className="border border-[#C46A36]/50 px-5 py-3 text-xs uppercase tracking-widest text-[#E0A15C] hover:bg-[#C46A36]/10"
            >
              Return to Dashboard
            </Link>

          </div>

        )}

        {/* SECTION HEADING */}

        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">

          <div>

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
              Crafted with Passion
            </p>

            <h2 className="font-serif text-5xl">
              Explore Our Dishes
            </h2>

          </div>

          {!loading && !error && (

            <p className="text-sm text-[#BCAF9F]">
              {filteredDishes.length} dishes available
            </p>

          )}

        </div>

        {/* SEARCH BAR */}

        <div className="mb-7 flex items-center gap-4 border border-white/15 bg-[#17171C] px-5">

          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#E0A15C"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >

            <circle cx="11" cy="11" r="7" />

            <path d="m16 16 5 5" />

          </svg>

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search your favourite dishes..."
            aria-label="Search restaurant menu"
            className="w-full bg-transparent py-5 text-sm text-[#F2E9DC] outline-none placeholder:text-[#81776F]"
          />

        </div>

        {/* CATEGORY FILTERS */}

        <div className="mb-12 flex flex-wrap gap-3">

          {categories.map((category) => (

            <button
              key={category}
              type="button"
              onClick={() =>
                setActiveCategory(category)
              }
              aria-pressed={
                activeCategory === category
              }
              className={`border px-6 py-3 text-xs font-semibold uppercase tracking-wider transition ${
                activeCategory === category
                  ? "border-[#C46A36] bg-[#C46A36] text-white"
                  : "border-white/15 bg-[#17171C] text-[#BCAF9F] hover:border-[#C46A36] hover:text-[#E0A15C]"
              }`}
            >
              {category}
            </button>

          ))}

        </div>

        {/* =====================================
            LOADING STATE
        ===================================== */}

        {loading ? (

          <div className="py-24 text-center">

            <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

            <h3 className="font-serif text-3xl">
              Preparing Our Menu...
            </h3>

          </div>

        ) : error ? (

          /* ERROR STATE */

          <div className="border border-red-500/30 bg-[#17171C] p-12 text-center">

            <h3 className="font-serif text-4xl">
              Menu Unavailable
            </h3>

            <p className="mt-4 text-sm text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError("");
                setReloadKey(
                  (previous) => previous + 1
                );
              }}
              className="mt-7 bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white"
            >
              Try Again
            </button>

          </div>

        ) : filteredDishes.length === 0 ? (

          /* EMPTY RESULTS */

          <div className="border border-white/10 bg-[#17171C] py-20 text-center">

            <h3 className="font-serif text-4xl">
              No Dishes Found
            </h3>

            <p className="mt-4 text-sm text-[#BCAF9F]">
              Try a different search or category.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
              className="mt-7 border border-[#C46A36] px-6 py-3 text-xs uppercase tracking-widest text-[#E0A15C]"
            >
              Show All Dishes
            </button>

          </div>

        ) : (

          /* =====================================
              MENU DISH CARDS
          ===================================== */

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">

            {filteredDishes.map((dish) => {

              const quantity =
                items.find(
                  (item) => item.id === dish.id
                )?.quantity || 0;

              return (

                <article
                  key={dish.id}
                  className="group flex flex-col overflow-hidden border border-white/10 bg-[#17171C] transition hover:border-[#C46A36]/50"
                >

                  {/* DISH IMAGE */}

                  <div className="relative h-64 overflow-hidden bg-[#0B0B0E]">

                    {dish.image ? (

                      <div
                        role="img"
                        aria-label={dish.name}
                        className="h-full w-full bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                        style={{
                          backgroundImage:
                            `url("${dish.image}")`,
                        }}
                      />

                    ) : (

                      <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#17171C] to-[#0B0B0E]">

                        <div className="flex h-16 w-16 items-center justify-center border border-[#C46A36]/50 font-serif text-3xl text-[#E0A15C]">
                          V&F
                        </div>

                        <p className="mt-5 text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                          Velvet & Flame
                        </p>

                      </div>

                    )}

                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />

                    {dish.featured && (

                      <span className="absolute left-4 top-4 bg-[#C46A36] px-4 py-2 text-[10px] font-semibold uppercase tracking-widest text-white">
                        Signature Dish
                      </span>

                    )}

                    {canOrder && quantity > 0 && (

                      <span className="absolute right-4 top-4 bg-[#0B0B0E]/90 px-3 py-2 text-xs text-[#E0A15C]">
                        {quantity} in cart
                      </span>

                    )}

                  </div>

                  {/* DISH INFORMATION */}

                  <div className="flex flex-1 flex-col p-7">

                    <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#E0A15C]">
                      {dish.category}
                    </p>

                    <h3 className="font-serif text-3xl leading-tight">
                      {dish.name}
                    </h3>

                    <p className="mt-4 flex-1 text-sm leading-7 text-[#BCAF9F]">
                      {dish.description}
                    </p>

                    <div className="mt-7 border-t border-white/10 pt-6">

                      <p className="mb-5 font-serif text-3xl text-[#E0A15C]">
                        {formatPrice(dish.price)}
                      </p>

                      {/* CUSTOMER ORDER BUTTON */}

                      {canOrder && (

                        <button
                          type="button"
                          disabled={quantity >= 99}
                          onClick={() =>
                            handleAddToCart(dish)
                          }
                          className="flex w-full items-center justify-center gap-3 bg-[#C46A36] px-5 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
                        >

                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >

                            <path d="M3 3h2l3 12h11l3-9H6" />

                            <circle
                              cx="9"
                              cy="20"
                              r="1"
                            />

                            <circle
                              cx="19"
                              cy="20"
                              r="1"
                            />

                          </svg>

                          {quantity >= 99
                            ? "Maximum Quantity"
                            : "Add to Cart"}

                        </button>

                      )}

                      {/* GUEST LOGIN BUTTON */}

                      {isGuest && (

                        <Link
                          href="/login"
                          className="block w-full border border-[#C46A36]/60 px-5 py-4 text-center text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
                        >
                          Sign In to Order
                        </Link>

                      )}

                      {/* STAFF VIEWING MODE */}

                      {isStaff && (

                        <p className="py-3 text-center text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                          Menu Viewing Only
                        </p>

                      )}

                    </div>

                  </div>

                </article>

              );
            })}

          </div>

        )}

      </section>

      {/* =====================================
          RESTAURANT FOOTER
      ===================================== */}

      <footer
        className={`border-t border-[#C46A36]/20 bg-[#17171C] px-6 py-12 ${
          canOrder && totalItems > 0
            ? "pb-36"
            : ""
        }`}
      >

        <div className="mx-auto max-w-7xl text-center">

          <Link
            href="/"
            className="font-serif text-3xl tracking-widest"
          >
            VELVET & FLAME
          </Link>

          <p className="mt-4 text-[10px] uppercase tracking-[0.25em] text-[#E0A15C]">
            The Art of Fire. The Taste of Luxury.
          </p>

          <p className="mt-5 text-sm text-[#BCAF9F]">
            Sargodha, Punjab, Pakistan
          </p>

          <p className="mt-8 text-xs text-[#888078]">
            &copy; {new Date().getFullYear()} Velvet & Flame.
            All rights reserved.
          </p>

        </div>

      </footer>

      {/* =====================================
          CUSTOMER CART SUMMARY
      ===================================== */}

      {canOrder && totalItems > 0 && (

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C46A36]/50 bg-[#17171C]/95 px-5 py-5 shadow-2xl backdrop-blur-lg">

          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">

            <div>

              <p className="text-xs text-[#BCAF9F]">
                {totalItems}{" "}

                {totalItems === 1
                  ? "item"
                  : "items"}{" "}

                in your cart
              </p>

              <p className="mt-1 font-serif text-2xl text-[#E0A15C]">
                {formatPrice(totalPrice)}
              </p>

            </div>

            <Link
              href="/cart"
              className="bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329]"
            >
              View Cart &rarr;
            </Link>

          </div>

        </div>

      )}

      {/* CART NOTIFICATION */}

      {notification && canOrder && (

        <div
          role="status"
          className="fixed right-5 top-24 z-50 max-w-sm border border-green-500/40 bg-[#17171C] p-5 shadow-2xl"
        >

          <p className="text-sm leading-6 text-green-300">
            {notification}
          </p>

        </div>

      )}

    </main>
  );
}