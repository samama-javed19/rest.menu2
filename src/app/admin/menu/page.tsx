"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import AuthButtons from "@/components/auth-buttons";
import AdminSidebar from "@/components/admin-sidebar";
import { useSession } from "@/lib/auth-client";

// ==========================================
// TYPES
// ==========================================

type Category = {
  id: number;
  name: string;
  slug: string;
};

type Dish = {
  id: number;
  name: string;
  description: string;
  price: string;
  imageUrl: string | null;
  categoryId: number;
  category: string;
  isAvailable: boolean;
  isFeatured: boolean;
};

type DishForm = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
};

const emptyForm: DishForm = {
  name: "",
  description: "",
  price: "",
  categoryId: "",
  imageUrl: "",
  isAvailable: true,
  isFeatured: false,
};

const inputStyle =
  "w-full border border-white/15 bg-[#0B0B0E] px-4 py-3 text-sm text-[#F2E9DC] outline-none transition focus:border-[#C46A36] placeholder:text-[#81776F]";

// ==========================================
// MENU MANAGEMENT PAGE
// ==========================================

export default function AdminMenuPage() {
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

  const [dishes, setDishes] =
    useState<Dish[]>([]);

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] =
    useState<number | null>(null);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [categoryFilter, setCategoryFilter] =
    useState("all");

  const [availabilityFilter, setAvailabilityFilter] =
    useState("all");

  const [showForm, setShowForm] =
    useState(false);

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [form, setForm] =
    useState<DishForm>(emptyForm);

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
  // LOAD MENU ITEMS
  // ==========================================

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/menu",
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load menu."
        );
      }

      setDishes(data.dishes);
      setCategories(data.categories);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve menu items."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && isAdmin) {
      loadMenu();
    }
  }, [isPending, isAdmin, loadMenu]);

  // ==========================================
  // SUCCESS MESSAGE TIMER
  // ==========================================

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => {
      setSuccess("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [success]);

  // ==========================================
  // SEARCH AND FILTERS
  // ==========================================

  const filteredDishes = useMemo(() => {
    const query = search.trim().toLowerCase();

    return dishes.filter((dish) => {
      const matchesSearch =
        dish.name.toLowerCase().includes(query) ||
        dish.description.toLowerCase().includes(query) ||
        dish.category.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === "all" ||
        String(dish.categoryId) === categoryFilter;

      const matchesAvailability =
        availabilityFilter === "all" ||
        (
          availabilityFilter === "available" &&
          dish.isAvailable
        ) ||
        (
          availabilityFilter === "unavailable" &&
          !dish.isAvailable
        );

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability
      );
    });
  }, [
    dishes,
    search,
    categoryFilter,
    availabilityFilter,
  ]);

  // ==========================================
  // ADD DISH FORM
  // ==========================================

  function openAddForm() {
    setEditingId(null);

    setForm({
      ...emptyForm,
      categoryId: categories[0]
        ? String(categories[0].id)
        : "",
    });

    setFormError("");
    setShowForm(true);
  }

  // ==========================================
  // EDIT DISH FORM
  // ==========================================

  function openEditForm(dish: Dish) {
    setEditingId(dish.id);

    setForm({
      name: dish.name,
      description: dish.description,
      price: dish.price,
      categoryId: String(dish.categoryId),
      imageUrl: dish.imageUrl || "",
      isAvailable: dish.isAvailable,
      isFeatured: dish.isFeatured,
    });

    setFormError("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  // ==========================================
  // CREATE OR UPDATE DISH
  // ==========================================

  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || deletingId !== null) return;

    setFormError("");
    setSaving(true);

    try {
      const endpoint =
        editingId === null
          ? "/api/admin/menu"
          : `/api/admin/menu/${editingId}`;

      const method =
        editingId === null
          ? "POST"
          : "PATCH";

      const response = await fetch(endpoint, {
        method,

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          price: form.price,
          categoryId: Number(form.categoryId),
          imageUrl: form.imageUrl.trim() || null,
          isAvailable: form.isAvailable,
          isFeatured: form.isFeatured,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save dish."
        );
      }

      setSuccess(
        editingId === null
          ? "New dish added successfully."
          : "Dish updated successfully."
      );

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadMenu();

    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save menu item."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // DELETE DISH
  // ==========================================

  async function handleDelete(dish: Dish) {
    if (deletingId !== null || saving) return;

    const confirmed = window.confirm(
      `Permanently delete "${dish.name}" from the menu?`
    );

    if (!confirmed) return;

    setDeletingId(dish.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/menu/${dish.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to delete dish."
        );
      }

      setSuccess(
        `${dish.name} deleted successfully.`
      );

      await loadMenu();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete dish."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ==========================================
  // FORMAT PRICE
  // ==========================================

  function formatPrice(price: string) {
    return `PKR ${Number(price).toLocaleString(
      "en-PK",
      {
        maximumFractionDigits: 2,
      }
    )}`;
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

              <p className="mt-1 text-[10px] uppercase tracking-widest text-[#E0A15C]">
                Administration Portal
              </p>

            </div>

          </Link>

          <AuthButtons />

        </div>

      </header>

      {/* ADMIN LAYOUT */}

      <div className="mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[250px_1fr]">

        {/* REUSABLE SIDEBAR */}

        <AdminSidebar />

        {/* MAIN CONTENT */}

        <section className="min-w-0 p-6 sm:p-10">

          {/* PAGE HEADING */}

          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">

            <div>

              <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
                Restaurant Operations
              </p>

              <h2 className="font-serif text-5xl sm:text-6xl">

                Menu{" "}

                <span className="italic text-[#E0A15C]">
                  Management
                </span>

              </h2>

              <p className="mt-4 text-sm text-[#BCAF9F]">
                Manage restaurant dishes, prices,
                availability and featured selections.
              </p>

            </div>

            <button
              type="button"
              disabled={
                loading ||
                saving ||
                deletingId !== null
              }
              onClick={openAddForm}
              className="bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:opacity-50"
            >
              + Add New Dish
            </button>

          </div>

          {/* STATISTICS */}

          <div className="mb-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

            {[
              {
                label: "Total Dishes",
                value: dishes.length,
                color: "text-[#E0A15C]",
              },
              {
                label: "Available",
                value: dishes.filter(
                  (dish) => dish.isAvailable
                ).length,
                color: "text-green-300",
              },
              {
                label: "Unavailable",
                value: dishes.filter(
                  (dish) => !dish.isAvailable
                ).length,
                color: "text-red-300",
              },
              {
                label: "Featured",
                value: dishes.filter(
                  (dish) => dish.isFeatured
                ).length,
                color: "text-[#E0A15C]",
              },
            ].map((stat) => (

              <div
                key={stat.label}
                className="border border-white/10 bg-[#17171C] p-6"
              >

                <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                  {stat.label}
                </p>

                <p className={`mt-4 font-serif text-5xl ${stat.color}`}>
                  {stat.value}
                </p>

              </div>

            ))}

          </div>

          {/* SUCCESS MESSAGE */}

          {success && (

            <div
              role="status"
              className="mb-6 border border-green-500/30 bg-green-500/10 px-5 py-4 text-sm text-green-300"
            >
              {success}
            </div>

          )}

          {/* ERROR MESSAGE */}

          {error && (

            <div
              role="alert"
              className="mb-6 border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
            >

              <p>{error}</p>

              <button
                type="button"
                onClick={loadMenu}
                disabled={saving || deletingId !== null}
                className="mt-3 underline"
              >
                Try Again
              </button>

            </div>

          )}

          {/* SEARCH AND FILTERS */}

          <div className="mb-8 grid gap-4 border border-white/10 bg-[#17171C] p-5 md:grid-cols-3">

            <input
              type="search"
              aria-label="Search menu items"
              placeholder="Search menu items..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className={inputStyle}
            />

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
              className={inputStyle}
            >

              <option value="all">
                All Categories
              </option>

              {categories.map((category) => (

                <option
                  key={category.id}
                  value={String(category.id)}
                >
                  {category.name}
                </option>

              ))}

            </select>

            <select
              aria-label="Filter by availability"
              value={availabilityFilter}
              onChange={(event) =>
                setAvailabilityFilter(event.target.value)
              }
              className={inputStyle}
            >

              <option value="all">
                All Statuses
              </option>

              <option value="available">
                Available
              </option>

              <option value="unavailable">
                Unavailable
              </option>

            </select>

          </div>

          {/* MENU TABLE */}

          {loading ? (

            <div className="py-20 text-center">

              <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

              <p className="font-serif text-3xl">
                Loading Menu...
              </p>

            </div>

          ) : (

            <div className="border border-white/10 bg-[#17171C]">

              <div className="flex items-center justify-between border-b border-white/10 p-6">

                <h3 className="font-serif text-3xl">
                  Restaurant Dishes
                </h3>

                <p className="text-xs text-[#BCAF9F]">
                  {filteredDishes.length} dishes
                </p>

              </div>

              {filteredDishes.length === 0 ? (

                <div className="px-6 py-16 text-center">

                  <h3 className="font-serif text-3xl">
                    No Dishes Found
                  </h3>

                  <p className="mt-4 text-sm text-[#BCAF9F]">
                    Try another search or add a new dish.
                  </p>

                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[850px] text-left">

                    <thead className="border-b border-white/10 bg-[#0B0B0E]">

                      <tr className="text-[10px] uppercase tracking-widest text-[#BCAF9F]">

                        <th className="px-5 py-5">
                          Dish
                        </th>

                        <th className="px-5 py-5">
                          Category
                        </th>

                        <th className="px-5 py-5">
                          Price
                        </th>

                        <th className="px-5 py-5">
                          Status
                        </th>

                        <th className="px-5 py-5">
                          Featured
                        </th>

                        <th className="px-5 py-5">
                          Actions
                        </th>

                      </tr>

                    </thead>

                    <tbody>

                      {filteredDishes.map((dish) => (

                        <tr
                          key={dish.id}
                          className="border-b border-white/10 transition hover:bg-white/5"
                        >

                          {/* DISH NAME AND IMAGE */}

                          <td className="px-5 py-5">

                            <div className="flex items-center gap-4">

                              <div className="h-16 w-16 shrink-0 overflow-hidden bg-[#0B0B0E]">

                                {dish.imageUrl ? (

                                  <div
                                    role="img"
                                    aria-label={dish.name}
                                    className="h-full w-full bg-cover bg-center"
                                    style={{
                                      backgroundImage:
                                        `url("${dish.imageUrl}")`,
                                    }}
                                  />

                                ) : (

                                  <div className="flex h-full items-center justify-center font-serif text-[#E0A15C]">
                                    V&F
                                  </div>

                                )}

                              </div>

                              <div>

                                <p className="font-semibold">
                                  {dish.name}
                                </p>

                                <p className="mt-2 text-xs text-[#BCAF9F]">
                                  ID: {dish.id}
                                </p>

                              </div>

                            </div>

                          </td>

                          <td className="px-5 py-5 text-sm text-[#BCAF9F]">
                            {dish.category}
                          </td>

                          <td className="whitespace-nowrap px-5 py-5 text-sm font-semibold text-[#E0A15C]">
                            {formatPrice(dish.price)}
                          </td>

                          {/* AVAILABILITY */}

                          <td className="px-5 py-5">

                            <span
                              className={`inline-block border px-3 py-2 text-[10px] uppercase tracking-wider ${
                                dish.isAvailable
                                  ? "border-green-500/30 bg-green-500/10 text-green-300"
                                  : "border-red-500/30 bg-red-500/10 text-red-300"
                              }`}
                            >

                              {dish.isAvailable
                                ? "Available"
                                : "Unavailable"}

                            </span>

                          </td>

                          {/* FEATURED STATUS */}

                          <td className="px-5 py-5">

                            <span
                              className={`text-xs ${
                                dish.isFeatured
                                  ? "text-[#E0A15C]"
                                  : "text-[#BCAF9F]"
                              }`}
                            >

                              {dish.isFeatured
                                ? "Yes"
                                : "No"}

                            </span>

                          </td>

                          {/* ACTIONS */}

                          <td className="px-5 py-5">

                            <div className="flex items-center gap-3">

                              <button
                                type="button"
                                disabled={
                                  saving ||
                                  deletingId !== null
                                }
                                onClick={() =>
                                  openEditForm(dish)
                                }
                                className="border border-[#C46A36]/50 px-4 py-2 text-xs text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white disabled:opacity-40"
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                disabled={
                                  saving ||
                                  deletingId !== null
                                }
                                onClick={() =>
                                  handleDelete(dish)
                                }
                                className="border border-red-500/30 px-4 py-2 text-xs text-red-300 transition hover:bg-red-500/20 disabled:opacity-40"
                              >

                                {deletingId === dish.id
                                  ? "Deleting..."
                                  : "Delete"}

                              </button>

                            </div>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </div>

          )}

          <footer className="mt-12 border-t border-white/10 py-8 text-center text-xs text-[#888078]">

            &copy; {new Date().getFullYear()} Velvet & Flame.
            Administration Portal.

          </footer>

        </section>

      </div>

      {/* =====================================
          ADD AND EDIT DISH FORM
      ===================================== */}

      {showForm && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-form-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#C46A36]/50 bg-[#17171C] p-7 shadow-2xl sm:p-9"
          >

            {/* FORM HEADER */}

            <div className="mb-8 flex items-start justify-between gap-4">

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#E0A15C]">
                  Menu Management
                </p>

                <h2
                  id="dish-form-title"
                  className="font-serif text-4xl"
                >

                  {editingId === null
                    ? "Add New Dish"
                    : "Edit Dish"}

                </h2>

              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeForm}
                aria-label="Close form"
                className="text-3xl text-[#BCAF9F] hover:text-white"
              >
                &times;
              </button>

            </div>

            {/* FORM ERROR */}

            {formError && (

              <div
                role="alert"
                className="mb-6 border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
              >
                {formError}
              </div>

            )}

            <form
              onSubmit={handleSave}
              className="space-y-6"
            >

              {/* DISH NAME */}

              <div>

                <label
                  htmlFor="dish-name"
                  className="mb-2 block text-sm"
                >
                  Dish Name
                </label>

                <input
                  id="dish-name"
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      name: event.target.value,
                    })
                  }
                  placeholder="Enter dish name"
                  minLength={2}
                  maxLength={200}
                  required
                  disabled={saving}
                  className={inputStyle}
                />

              </div>

              {/* DESCRIPTION */}

              <div>

                <label
                  htmlFor="dish-description"
                  className="mb-2 block text-sm"
                >
                  Description
                </label>

                <textarea
                  id="dish-description"
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe this dish..."
                  minLength={5}
                  maxLength={2000}
                  required
                  disabled={saving}
                  className={inputStyle}
                />

              </div>

              {/* PRICE AND CATEGORY */}

              <div className="grid gap-5 sm:grid-cols-2">

                <div>

                  <label
                    htmlFor="dish-price"
                    className="mb-2 block text-sm"
                  >
                    Price (PKR)
                  </label>

                  <input
                    id="dish-price"
                    type="number"
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        price: event.target.value,
                      })
                    }
                    placeholder="850"
                    required
                    disabled={saving}
                    className={inputStyle}
                  />

                </div>

                <div>

                  <label
                    htmlFor="dish-category"
                    className="mb-2 block text-sm"
                  >
                    Category
                  </label>

                  <select
                    id="dish-category"
                    value={form.categoryId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        categoryId: event.target.value,
                      })
                    }
                    required
                    disabled={saving}
                    className={inputStyle}
                  >

                    <option value="">
                      Select Category
                    </option>

                    {categories.map((category) => (

                      <option
                        key={category.id}
                        value={String(category.id)}
                      >
                        {category.name}
                      </option>

                    ))}

                  </select>

                </div>

              </div>

              {/* IMAGE URL */}

              <div>

                <label
                  htmlFor="dish-image"
                  className="mb-2 block text-sm"
                >
                  Image URL (Optional)
                </label>

                <input
                  id="dish-image"
                  type="url"
                  value={form.imageUrl}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      imageUrl: event.target.value,
                    })
                  }
                  placeholder="https://example.com/dish.jpg"
                  disabled={saving}
                  maxLength={2048}
                  className={inputStyle}
                />

                <p className="mt-2 text-xs text-[#BCAF9F]">
                  Enter a direct HTTPS link to a food image.
                </p>

              </div>

              {/* IMAGE PREVIEW */}

              {form.imageUrl.startsWith("https://") && (

                <div
                  role="img"
                  aria-label="Dish image preview"
                  className="h-40 border border-white/10 bg-[#0B0B0E] bg-cover bg-center"
                  style={{
                    backgroundImage:
                      `url("${form.imageUrl}")`,
                  }}
                />

              )}

              {/* DISH SETTINGS */}

              <div className="space-y-5 border border-white/10 bg-[#0B0B0E] p-5">

                <label className="flex cursor-pointer items-start gap-4">

                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    disabled={saving}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        isAvailable: event.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4 accent-[#C46A36]"
                  />

                  <div>

                    <p className="text-sm font-semibold">
                      Available for Ordering
                    </p>

                    <p className="mt-1 text-xs leading-6 text-[#BCAF9F]">
                      Customers can see and order this dish.
                    </p>

                  </div>

                </label>

                <label className="flex cursor-pointer items-start gap-4">

                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    disabled={saving}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        isFeatured: event.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4 accent-[#C46A36]"
                  />

                  <div>

                    <p className="text-sm font-semibold">
                      Featured Dish
                    </p>

                    <p className="mt-1 text-xs leading-6 text-[#BCAF9F]">
                      Eligible to appear in the signature
                      dishes section of the homepage.
                    </p>

                  </div>

                </label>

              </div>

              {/* FORM ACTIONS */}

              <div className="flex flex-wrap justify-end gap-4 border-t border-white/10 pt-6">

                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  className="border border-white/20 px-6 py-4 text-xs font-semibold uppercase tracking-widest text-[#BCAF9F] hover:text-white"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saving
                    ? "Saving..."
                    : editingId === null
                      ? "Add Dish"
                      : "Save Changes"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </main>
  );
}