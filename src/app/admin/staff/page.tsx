"use client";

import {
  useCallback,
  useEffect,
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

type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean | null;
  createdAt: string;
};

type StaffForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type FormMode = "create" | "edit" | "reset-password";

const emptyForm: StaffForm = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const inputStyle =
  "w-full border border-white/15 bg-[#0B0B0E] px-4 py-3 text-sm text-[#F2E9DC] outline-none focus:border-[#C46A36] placeholder:text-[#81776F]";

const actionStyle =
  "border border-[#C46A36]/40 px-4 py-2 text-xs text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white disabled:opacity-40";

// ==========================================
// STAFF MANAGEMENT PAGE
// ==========================================

export default function AdminStaffPage() {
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

  const [staff, setStaff] =
    useState<StaffMember[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] =
    useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");

  const [showForm, setShowForm] =
    useState(false);

  const [formMode, setFormMode] =
    useState<FormMode>("create");

  const [selectedStaff, setSelectedStaff] =
    useState<StaffMember | null>(null);

  const [form, setForm] =
    useState<StaffForm>(emptyForm);

  const [showPassword, setShowPassword] =
    useState(false);

  // ==========================================
  // VERIFY ADMINISTRATOR ACCESS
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
  // LOAD STAFF ACCOUNTS
  // ==========================================

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/staff",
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
          data.message || "Unable to load staff."
        );
      }

      setStaff(data.staff);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve staff accounts."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!isPending && isAdmin) {
      loadStaff();
    }
  }, [isPending, isAdmin, loadStaff]);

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
  // OPEN CREATE FORM
  // ==========================================

  function openCreateForm() {
    setSelectedStaff(null);
    setFormMode("create");
    setForm(emptyForm);
    setFormError("");
    setShowPassword(false);
    setShowForm(true);
  }

  // ==========================================
  // OPEN EDIT FORM
  // ==========================================

  function openEditForm(member: StaffMember) {
    setSelectedStaff(member);
    setFormMode("edit");

    setForm({
      name: member.name,
      email: member.email,
      password: "",
      confirmPassword: "",
    });

    setFormError("");
    setShowPassword(false);
    setShowForm(true);
  }

  // ==========================================
  // OPEN PASSWORD RESET FORM
  // ==========================================

  function openPasswordForm(member: StaffMember) {
    setSelectedStaff(member);
    setFormMode("reset-password");
    setForm(emptyForm);
    setFormError("");
    setShowPassword(false);
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setSelectedStaff(null);
    setForm(emptyForm);
    setFormError("");
    setShowPassword(false);
  }

  // ==========================================
  // CREATE, EDIT OR RESET PASSWORD
  // ==========================================

  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || busyId) return;

    setFormError("");
    setSuccess("");

    if (formMode !== "edit") {
      const strongPassword =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

      if (!strongPassword.test(form.password)) {
        setFormError(
          "Password must contain at least 8 characters, an uppercase letter, a lowercase letter, a number and a special character."
        );

        return;
      }

      if (
        form.password !== form.confirmPassword
      ) {
        setFormError("Passwords do not match.");
        return;
      }
    }

    if (
      formMode !== "create" &&
      !selectedStaff
    ) {
      setFormError(
        "No staff account selected."
      );

      return;
    }

    setSaving(true);

    try {
      let endpoint = "/api/admin/staff";
      let method = "POST";
      let payload: Record<string, string>;

      if (formMode === "create") {
        payload = {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: "waiter",
        };

      } else if (formMode === "edit") {
        endpoint =
          `/api/admin/staff/${encodeURIComponent(selectedStaff!.id)}`;

        method = "PATCH";

        payload = {
          action: "edit",
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
        };

      } else {
        endpoint =
          `/api/admin/staff/${encodeURIComponent(selectedStaff!.id)}`;

        method = "PATCH";

        payload = {
          action: "reset-password",
          password: form.password,
        };
      }

      const response = await fetch(endpoint, {
        method,

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save staff account."
        );
      }

      setSuccess(
        data.message || "Changes saved successfully."
      );

      setShowForm(false);
      setSelectedStaff(null);
      setForm(emptyForm);
      setShowPassword(false);

      await loadStaff();

    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save account."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // ACTIVATE OR DEACTIVATE STAFF
  // ==========================================

  async function toggleStatus(member: StaffMember) {
    if (busyId || saving) return;

    const action = member.banned
      ? "activate"
      : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${member.name}'s account?`
    );

    if (!confirmed) return;

    setBusyId(member.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/staff/${encodeURIComponent(member.id)}`,
        {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            action,
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to update account."
        );
      }

      setSuccess(data.message);

      await loadStaff();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update account status."
      );
    } finally {
      setBusyId(null);
    }
  }

  // ==========================================
  // DELETE STAFF ACCOUNT
  // ==========================================

  async function deleteStaff(member: StaffMember) {
    if (busyId || saving) return;

    const confirmed = window.confirm(
      `Permanently delete ${member.name}'s account? This action cannot be reversed.`
    );

    if (!confirmed) return;

    setBusyId(member.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/staff/${encodeURIComponent(member.id)}`,
        {
          method: "DELETE",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to delete account."
        );
      }

      setSuccess(data.message);

      await loadStaff();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete staff account."
      );
    } finally {
      setBusyId(null);
    }
  }

  // ==========================================
  // STATISTICS AND FILTERS
  // ==========================================

  const activeStaff = staff.filter(
    (member) => !member.banned
  ).length;

  const inactiveStaff = staff.filter(
    (member) => member.banned
  ).length;

  const filteredStaff = staff.filter((member) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "all" ||
      (
        statusFilter === "active" &&
        !member.banned
      ) ||
      (
        statusFilter === "inactive" &&
        member.banned
      );

    return matchesSearch && matchesStatus;
  });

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

          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">

            <div>

              <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
                Restaurant Operations
              </p>

              <h2 className="font-serif text-5xl sm:text-6xl">

                Staff{" "}

                <span className="italic text-[#E0A15C]">
                  Management
                </span>

              </h2>

              <p className="mt-4 text-sm text-[#BCAF9F]">
                Create and manage authorised restaurant
                staff accounts.
              </p>

            </div>

            <button
              type="button"
              disabled={
                loading ||
                saving ||
                busyId !== null
              }
              onClick={openCreateForm}
              className="bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#A85329] disabled:opacity-50"
            >
              + Add Staff Member
            </button>

          </div>

          {/* STATISTICS */}

          <div className="mb-9 grid gap-5 sm:grid-cols-3">

            {[
              {
                label: "Total Staff",
                value: staff.length,
                color: "text-[#E0A15C]",
              },
              {
                label: "Active Accounts",
                value: activeStaff,
                color: "text-green-300",
              },
              {
                label: "Inactive Accounts",
                value: inactiveStaff,
                color: "text-red-300",
              },
            ].map((stat) => (

              <article
                key={stat.label}
                className="border border-white/10 bg-[#17171C] p-6"
              >

                <p className="text-xs uppercase tracking-widest text-[#BCAF9F]">
                  {stat.label}
                </p>

                <p className={`mt-5 font-serif text-5xl ${stat.color}`}>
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

              <p>{error}</p>

              <button
                type="button"
                onClick={loadStaff}
                disabled={
                  busyId !== null || saving
                }
                className="mt-3 underline"
              >
                Refresh Staff
              </button>

            </div>

          )}

          {/* SEARCH AND FILTERS */}

          <div className="mb-8 grid gap-4 border border-white/10 bg-[#17171C] p-5 md:grid-cols-[1fr_220px]">

            <input
              type="search"
              aria-label="Search staff"
              placeholder="Search staff by name or email..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className={inputStyle}
            />

            <select
              aria-label="Filter staff status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className={inputStyle}
            >

              <option value="all">
                All Accounts
              </option>

              <option value="active">
                Active Accounts
              </option>

              <option value="inactive">
                Inactive Accounts
              </option>

            </select>

          </div>

          {/* STAFF DIRECTORY */}

          <div className="border border-white/10 bg-[#17171C]">

            <div className="flex items-center justify-between gap-4 border-b border-white/10 p-6">

              <h3 className="font-serif text-3xl">
                Staff Directory
              </h3>

              <p className="text-xs text-[#BCAF9F]">
                {filteredStaff.length} members
              </p>

            </div>

            {loading ? (

              <div className="py-16 text-center">

                <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

                <p className="text-[#BCAF9F]">
                  Loading staff accounts...
                </p>

              </div>

            ) : filteredStaff.length === 0 ? (

              <div className="px-6 py-16 text-center">

                <h3 className="font-serif text-4xl">
                  No Staff Found
                </h3>

                <p className="mt-4 text-sm text-[#BCAF9F]">
                  {error
                    ? "Unable to load staff accounts. Please refresh."
                    : "Add a waiter account or change your search filters."}
                </p>

              </div>

            ) : (

              <div className="divide-y divide-white/10">

                {filteredStaff.map((member) => (

                  <article
                    key={member.id}
                    className="p-6"
                  >

                    <div className="flex flex-wrap items-start justify-between gap-5">

                      <div className="flex min-w-0 items-center gap-4">

                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#C46A36] bg-[#0B0B0E] font-serif text-2xl text-[#E0A15C]">

                          {member.name
                            .charAt(0)
                            .toUpperCase()}

                        </div>

                        <div className="min-w-0">

                          <h4 className="font-serif text-3xl">
                            {member.name}
                          </h4>

                          <p className="mt-2 break-all text-sm text-[#BCAF9F]">
                            {member.email}
                          </p>

                          <p className="mt-2 text-[10px] uppercase tracking-widest text-[#E0A15C]">
                            Role: Waiter
                          </p>

                        </div>

                      </div>

                      <span
                        className={`border px-4 py-2 text-xs uppercase tracking-widest ${
                          member.banned
                            ? "border-red-500/30 bg-red-500/10 text-red-300"
                            : "border-green-500/30 bg-green-500/10 text-green-300"
                        }`}
                      >

                        {member.banned
                          ? "Inactive"
                          : "Active"}

                      </span>

                    </div>

                    <p className="mt-5 text-xs text-[#BCAF9F]">

                      Created:{" "}

                      {new Date(
                        member.createdAt
                      ).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "Asia/Karachi",
                      })}

                    </p>

                    {/* STAFF ACTIONS */}

                    <div className="mt-6 flex flex-wrap gap-3">

                      <button
                        type="button"
                        disabled={
                          busyId !== null || saving
                        }
                        onClick={() =>
                          openEditForm(member)
                        }
                        className={actionStyle}
                      >
                        Edit Details
                      </button>

                      <button
                        type="button"
                        disabled={
                          busyId !== null || saving
                        }
                        onClick={() =>
                          openPasswordForm(member)
                        }
                        className={actionStyle}
                      >
                        Reset Password
                      </button>

                      <button
                        type="button"
                        disabled={
                          busyId !== null || saving
                        }
                        onClick={() =>
                          toggleStatus(member)
                        }
                        className={actionStyle}
                      >

                        {busyId === member.id
                          ? "Processing..."
                          : member.banned
                            ? "Activate"
                            : "Deactivate"}

                      </button>

                      <button
                        type="button"
                        disabled={
                          busyId !== null || saving
                        }
                        onClick={() =>
                          deleteStaff(member)
                        }
                        className="border border-red-500/30 px-4 py-2 text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-40"
                      >
                        Delete Account
                      </button>

                    </div>

                  </article>

                ))}

              </div>

            )}

          </div>

          {/* WAITER PERMISSIONS */}

          <div className="mt-9 border border-[#C46A36]/30 bg-[#17171C] p-7">

            <h3 className="font-serif text-3xl">
              Waiter Permissions
            </h3>

            <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">

              <p className="text-green-300">
                ✓ View customer orders
              </p>

              <p className="text-green-300">
                ✓ Mark orders as completed
              </p>

              <p className="text-red-300">
                ✕ Add, edit or delete menu items
              </p>

              <p className="text-red-300">
                ✕ Manage staff accounts
              </p>

              <p className="text-red-300">
                ✕ Access administrator dashboard
              </p>

              <p className="text-red-300">
                ✕ Modify order prices
              </p>

            </div>

          </div>

          {/* FOOTER */}

          <footer className="mt-12 border-t border-white/10 py-8 text-center text-xs text-[#888078]">

            &copy; {new Date().getFullYear()} Velvet & Flame.
            Administration Portal.

          </footer>

        </section>

      </div>

      {/* =====================================
          STAFF ACCOUNT FORM
      ===================================== */}

      {showForm && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-form-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto border border-[#C46A36]/50 bg-[#17171C] p-7 sm:p-9"
          >

            {/* FORM HEADER */}

            <div className="mb-8 flex items-start justify-between gap-4">

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#E0A15C]">
                  Staff Management
                </p>

                <h2
                  id="staff-form-title"
                  className="font-serif text-4xl"
                >

                  {formMode === "create"
                    ? "Create Staff Account"
                    : formMode === "edit"
                      ? "Edit Staff Account"
                      : "Reset Password"}

                </h2>

                {selectedStaff && (

                  <p className="mt-3 text-sm text-[#BCAF9F]">
                    {selectedStaff.name}
                  </p>

                )}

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

              {/* NAME AND EMAIL */}

              {formMode !== "reset-password" && (

                <>

                  <div>

                    <label
                      htmlFor="staff-name"
                      className="mb-2 block text-sm"
                    >
                      Full Name
                    </label>

                    <input
                      id="staff-name"
                      type="text"
                      value={form.name}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          name: event.target.value,
                        })
                      }
                      minLength={2}
                      maxLength={100}
                      required
                      disabled={saving}
                      placeholder="Enter staff member's name"
                      className={inputStyle}
                    />

                  </div>

                  <div>

                    <label
                      htmlFor="staff-email"
                      className="mb-2 block text-sm"
                    >
                      Email Address
                    </label>

                    <input
                      id="staff-email"
                      type="email"
                      value={form.email}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          email: event.target.value,
                        })
                      }
                      maxLength={254}
                      required
                      disabled={saving}
                      placeholder="Enter staff email address"
                      className={inputStyle}
                    />

                  </div>

                </>

              )}

              {/* PASSWORD FIELDS */}

              {formMode !== "edit" && (

                <>

                  <div>

                    <label
                      htmlFor="staff-password"
                      className="mb-2 block text-sm"
                    >
                      New Password
                    </label>

                    <div className="relative">

                      <input
                        id="staff-password"
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        value={form.password}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            password: event.target.value,
                          })
                        }
                        minLength={8}
                        maxLength={128}
                        autoComplete="new-password"
                        required
                        disabled={saving}
                        placeholder="Create a strong password"
                        className={`${inputStyle} pr-14`}
                      />

                      <button
                        type="button"
                        aria-label={
                          showPassword
                            ? "Hide passwords"
                            : "Show passwords"
                        }
                        aria-pressed={showPassword}
                        onClick={() =>
                          setShowPassword(!showPassword)
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E0A15C]"
                      >

                        <svg
                          width="21"
                          height="21"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >

                          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />

                          <circle
                            cx="12"
                            cy="12"
                            r="3"
                          />

                          {showPassword && (
                            <path d="M3 3l18 18" />
                          )}

                        </svg>

                      </button>

                    </div>

                    <p className="mt-3 text-xs leading-6 text-[#BCAF9F]">
                      Minimum 8 characters, including
                      uppercase, lowercase, number
                      and special character.
                    </p>

                  </div>

                  <div>

                    <label
                      htmlFor="confirm-password"
                      className="mb-2 block text-sm"
                    >
                      Confirm Password
                    </label>

                    <input
                      id="confirm-password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      value={form.confirmPassword}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          confirmPassword:
                            event.target.value,
                        })
                      }
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      disabled={saving}
                      placeholder="Confirm password"
                      className={inputStyle}
                    />

                    {form.confirmPassword && (

                      <p
                        className={`mt-3 text-xs ${
                          form.password ===
                          form.confirmPassword
                            ? "text-green-300"
                            : "text-red-300"
                        }`}
                      >

                        {form.password ===
                        form.confirmPassword
                          ? "✓ Passwords match"
                          : "✕ Passwords do not match"}

                      </p>

                    )}

                  </div>

                </>

              )}

              {/* FIXED ACCOUNT ROLE */}

              {formMode === "create" && (

                <div className="border border-[#C46A36]/30 bg-[#0B0B0E] p-5">

                  <p className="text-[10px] uppercase tracking-widest text-[#BCAF9F]">
                    Assigned Role
                  </p>

                  <p className="mt-3 font-serif text-3xl text-[#E0A15C]">
                    Waiter
                  </p>

                  <p className="mt-3 text-xs leading-6 text-[#BCAF9F]">
                    This account will only have
                    permission to view orders and
                    mark them completed.
                  </p>

                </div>

              )}

              {/* PASSWORD RESET NOTICE */}

              {formMode === "reset-password" && (

                <p className="border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-6 text-amber-300">
                  Resetting the password will revoke
                  existing sessions. The staff member
                  must sign in again using the new password.
                </p>

              )}

              {/* FORM BUTTONS */}

              <div className="flex flex-wrap justify-end gap-4 border-t border-white/10 pt-6">

                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  className="border border-white/20 px-5 py-4 text-xs uppercase tracking-widest text-[#BCAF9F]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#C46A36] px-6 py-4 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#A85329] disabled:opacity-50"
                >

                  {saving
                    ? "Saving..."
                    : formMode === "create"
                      ? "Create Account"
                      : formMode === "edit"
                        ? "Save Changes"
                        : "Reset Password"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </main>
  );
}