import Link from "next/link";
import { asc, eq } from "drizzle-orm";

import Navbar from "@/components/navbar";
import { db } from "@/lib/db";
import { categories, menuItems } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ==========================================
// MENU DATA TYPE
// ==========================================

type Dish = {
  id: number;
  name: string;
  description: string;
  price: string;
  image: string | null;
  category: string;
  featured: boolean;
};

// ==========================================
// FETCH MENU FROM NEON
// ==========================================

async function getRestaurantMenu(): Promise<Dish[]> {
  return db
    .select({
      id: menuItems.id,
      name: menuItems.name,
      description: menuItems.description,
      price: menuItems.price,
      image: menuItems.imageUrl,
      category: categories.name,
      featured: menuItems.isFeatured,
    })
    .from(menuItems)
    .innerJoin(
      categories,
      eq(menuItems.categoryId, categories.id)
    )
    .where(eq(menuItems.isAvailable, true))
    .orderBy(asc(menuItems.id));
}

// ==========================================
// PRICE FORMATTER
// ==========================================

function formatPrice(price: string) {
  return `PKR ${Number(price).toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
}

// ==========================================
// REUSABLE FOOD CARD
// ==========================================

function FoodCard({ dish }: { dish: Dish }) {
  return (
    <article className="group overflow-hidden border border-white/10 bg-[#17171C] transition duration-300 hover:border-[#C46A36]/70">

      <div className="relative h-64 overflow-hidden bg-[#29252A]">

        {dish.image ? (
          <div
            role="img"
            aria-label={dish.name}
            className="h-full w-full bg-cover bg-center transition duration-500 group-hover:scale-105"
            style={{
              backgroundImage: `url("${dish.image}")`,
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center font-serif text-2xl text-[#E0A15C]">
            VELVET & FLAME
          </div>
        )}

        {dish.featured && (
          <span className="absolute left-4 top-4 bg-[#C46A36] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white">
            Chef&apos;s Signature
          </span>
        )}

      </div>

      <div className="p-7">

        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E0A15C]">
          {dish.category}
        </p>

        <h3 className="font-serif text-3xl leading-tight">
          {dish.name}
        </h3>

        <p className="mt-4 min-h-20 text-sm leading-7 text-[#BCAF9F]">
          {dish.description}
        </p>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-5">

          <span className="font-semibold text-[#E0A15C]">
            {formatPrice(dish.price)}
          </span>

          <Link
            href="/menu"
            className="text-xs uppercase tracking-wider text-[#F2E9DC] transition hover:text-[#E0A15C]"
          >
            View Menu &rarr;
          </Link>

        </div>

      </div>

    </article>
  );
}

// ==========================================
// MAIN HOMEPAGE
// ==========================================

export default async function HomePage() {

  let dishes: Dish[] = [];
  let menuUnavailable = false;

  try {
    dishes = await getRestaurantMenu();
  } catch (error) {
    console.error("Unable to load homepage menu:", error);
    menuUnavailable = true;
  }

  const signatureDishes = dishes
    .filter((dish) => dish.featured)
    .slice(0, 3);

  const menuPreview = dishes.slice(0, 6);

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      {/* =====================================
          SHARED NAVIGATION BAR
      ===================================== */}

      <Navbar />

      {/* =====================================
          CINEMATIC HERO SECTION
      ===================================== */}

      <section
        className="relative flex min-h-[700px] items-center overflow-hidden bg-cover bg-center lg:min-h-[780px]"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(11,11,14,0.98) 0%, rgba(11,11,14,0.84) 46%, rgba(11,11,14,0.40) 100%), url('https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1800&q=90')",
        }}
      >

        <div className="absolute bottom-0 left-0 top-0 w-1 bg-[#C46A36]/70" />

        <div className="relative mx-auto w-full max-w-7xl px-6 py-24 lg:px-10">

          <div className="max-w-3xl">

            <div className="mb-8 flex items-center gap-4">

              <div className="h-px w-12 bg-[#C46A36]" />

              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#E0A15C] sm:tracking-[0.35em]">
                An Extraordinary Dining Experience
              </span>

            </div>

            <h1 className="font-serif text-6xl leading-[1.05] tracking-tight sm:text-7xl lg:text-[105px]">

              The Art

              <br />

              of{" "}

              <span className="italic text-[#E0A15C]">
                Fire.
              </span>

              <br />

              The Taste

              <br />

              of{" "}

              <span className="italic text-[#E0A15C]">
                Luxury.
              </span>

            </h1>

            <p className="mt-9 max-w-xl text-base leading-8 text-[#D1C5BA] sm:text-lg">

              Experience the soul of Pakistani cuisine,
              elevated through bold flavours, timeless
              traditions and contemporary culinary artistry.

            </p>

            <div className="mt-11 flex flex-wrap gap-4">

              <Link
                href="/menu"
                className="bg-[#C46A36] px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:bg-[#A85329]"
              >
                Explore Our Menu &rarr;
              </Link>

              <Link
                href="/#about"
                className="border border-white/30 px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] transition hover:border-[#E0A15C] hover:text-[#E0A15C]"
              >
                Discover Our Story
              </Link>

            </div>

          </div>

        </div>

        <p className="absolute bottom-8 right-8 hidden text-xs uppercase tracking-[0.25em] text-white/60 md:block">

          Sargodha, Pakistan

        </p>

      </section>

      {/* =====================================
          RESTAURANT INTRODUCTION
      ===================================== */}

      <section
        id="about"
        className="scroll-mt-24 px-6 py-24 lg:py-32"
      >

        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">

          <div>

            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">

              Our Philosophy

            </p>

            <h2 className="font-serif text-5xl leading-tight sm:text-6xl">

              Where Tradition

              <br />

              Meets{" "}

              <span className="italic text-[#E0A15C]">
                Elegance.
              </span>

            </h2>

            <div className="my-8 h-px w-20 bg-[#C46A36]" />

            <p className="mb-6 leading-8 text-[#C8BCAF]">

              At Velvet & Flame, we believe exceptional
              dining begins with passion. Our kitchen
              celebrates the rich heritage of Pakistani
              flavours through a modern and refined
              culinary experience.

            </p>

            <p className="leading-8 text-[#C8BCAF]">

              From beautifully grilled BBQ to aromatic
              traditional dishes, every creation is
              prepared to deliver unforgettable flavour
              and presentation.

            </p>

            <Link
              href="/menu"
              className="mt-10 inline-block border-b border-[#C46A36] pb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#E0A15C]"
            >

              Discover Our Cuisine &rarr;

            </Link>

          </div>

          <div className="relative">

            <div
              className="h-[420px] bg-cover bg-center sm:h-[560px]"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=85')",
              }}
            />

            <div className="absolute -bottom-5 left-0 border border-[#C46A36]/50 bg-[#17171C] px-7 py-6 sm:-left-7">

              <p className="font-serif text-3xl text-[#E0A15C]">

                Crafted with Passion

              </p>

              <p className="mt-1 text-xs uppercase tracking-widest text-[#D2C5B8]">

                Inspired by Tradition

              </p>

            </div>

          </div>

        </div>

      </section>

      {/* =====================================
          SIGNATURE DISHES
      ===================================== */}

      <section className="bg-[#17171C] px-6 py-24 lg:py-28">

        <div className="mx-auto max-w-7xl">

          <div className="mb-14 text-center">

            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">

              The Chef&apos;s Selection

            </p>

            <h2 className="font-serif text-5xl sm:text-6xl">

              Our{" "}

              <span className="italic text-[#E0A15C]">
                Signatures
              </span>

            </h2>

            <p className="mx-auto mt-5 max-w-xl leading-7 text-[#C8BCAF]">

              Discover our most distinctive creations,
              expertly prepared and beautifully presented.

            </p>

          </div>

          {signatureDishes.length > 0 ? (

            <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">

              {signatureDishes.map((dish) => (
                <FoodCard key={dish.id} dish={dish} />
              ))}

            </div>

          ) : (

            <p className="text-center text-[#C8BCAF]">

              {menuUnavailable
                ? "Our menu is temporarily unavailable. Please try again shortly."
                : "Our signature collection is being prepared."}

            </p>

          )}

          <div className="mt-12 text-center">

            <Link
              href="/menu"
              className="inline-block border border-[#C46A36] px-9 py-4 text-xs font-bold uppercase tracking-[0.2em] text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
            >

              Explore Full Menu &rarr;

            </Link>

          </div>

        </div>

      </section>

      {/* =====================================
          LIVE MENU PREVIEW
      ===================================== */}

      <section className="px-6 py-24 lg:py-32">

        <div className="mx-auto max-w-7xl">

          <div className="mb-14 text-center">

            <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-[#E0A15C]">

              Explore the Flavours

            </p>

            <h2 className="font-serif text-5xl sm:text-6xl">

              The{" "}

              <span className="italic text-[#E0A15C]">
                Menu
              </span>

            </h2>

            <p className="mx-auto mt-6 max-w-xl leading-8 text-[#BCAF9F]">

              A glimpse of our carefully crafted collection
              of Pakistani favourites.

            </p>

          </div>

          {menuPreview.length > 0 ? (

            <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">

              {menuPreview.map((dish) => (
                <FoodCard key={dish.id} dish={dish} />
              ))}

            </div>

          ) : (

            <p className="text-center text-[#BCAF9F]">

              {menuUnavailable
                ? "Unable to load our menu right now."
                : "Our menu is coming soon."}

            </p>

          )}

          <div className="mt-12 text-center">

            <Link
              href="/menu"
              className="inline-block bg-[#C46A36] px-10 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:bg-[#A85329]"
            >

              View Complete Menu &rarr;

            </Link>

          </div>

        </div>

      </section>

      {/* =====================================
          BRAND EXPERIENCE
      ===================================== */}

      <section className="relative overflow-hidden bg-[#17171C] px-6 py-24 text-center lg:py-32">

        <div className="pointer-events-none absolute left-1/2 top-0 h-60 w-60 -translate-x-1/2 rounded-full bg-[#C46A36]/10 blur-3xl" />

        <div className="relative mx-auto max-w-4xl">

          <p className="mb-6 text-xs uppercase tracking-[0.35em] text-[#E0A15C]">

            More Than Just Dining

          </p>

          <h2 className="font-serif text-5xl leading-tight sm:text-7xl">

            Every Flame

            <br />

            Tells a{" "}

            <span className="italic text-[#E0A15C]">
              Story.
            </span>

          </h2>

          <p className="mx-auto mt-8 max-w-2xl leading-8 text-[#C8BCAF]">

            Every spice, every flame and every dish is part
            of our commitment to creating an extraordinary
            dining experience.

          </p>

          <Link
            href="/#contact"
            className="mt-10 inline-block bg-[#C46A36] px-9 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white transition hover:bg-[#A85329]"
          >

            Find Us

          </Link>

        </div>

      </section>

      {/* =====================================
          CONTACT SECTION
      ===================================== */}

      <section
        id="contact"
        className="scroll-mt-24 px-6 py-24"
      >

        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">

          <div>

            <p className="mb-4 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">

              Visit Velvet & Flame

            </p>

            <h2 className="font-serif text-5xl leading-tight">

              Come Experience

              <br />

              <span className="italic text-[#E0A15C]">
                Something Special.
              </span>

            </h2>

            <p className="mt-7 max-w-lg leading-8 text-[#C8BCAF]">

              Discover exquisite flavours and contemporary
              dining in Sargodha, Pakistan.

            </p>

          </div>

          <div className="grid gap-8 sm:grid-cols-2">

            <div className="border-l-2 border-[#C46A36] pl-5">

              <h3 className="mb-3 font-serif text-2xl">
                Our Location
              </h3>

              <p className="text-sm leading-7 text-[#C8BCAF]">

                Sargodha

                <br />

                Punjab, Pakistan

              </p>

            </div>

            <div className="border-l-2 border-[#C46A36] pl-5">

              <h3 className="mb-3 font-serif text-2xl">
                Opening Hours
              </h3>

              <p className="text-sm leading-7 text-[#C8BCAF]">

                To Be Announced

              </p>

            </div>

            <div className="border-l-2 border-[#C46A36] pl-5">

              <h3 className="mb-3 font-serif text-2xl">
                Contact
              </h3>

              <p className="text-sm leading-7 text-[#C8BCAF]">

                Details coming soon

              </p>

            </div>

            <div className="border-l-2 border-[#C46A36] pl-5">

              <h3 className="mb-3 font-serif text-2xl">
                Experience
              </h3>

              <p className="text-sm leading-7 text-[#C8BCAF]">

                Pakistani Cuisine

                <br />

                Contemporary Fine Dining

              </p>

            </div>

          </div>

        </div>

      </section>

      {/* =====================================
          FOOTER
      ===================================== */}

      <footer className="border-t border-white/10 bg-[#08080A] px-6 py-14">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">

          <div>

            <h2 className="font-serif text-3xl tracking-wider">

              VELVET & FLAME

            </h2>

            <p className="mt-2 text-sm italic text-[#E0A15C]">

              The Art of Fire. The Taste of Luxury.

            </p>

          </div>

          <nav className="flex flex-wrap justify-center gap-6 text-xs uppercase tracking-wider text-[#C8BCAF]">

            <Link
              href="/"
              className="hover:text-[#E0A15C]"
            >
              Home
            </Link>

            <Link
              href="/menu"
              className="hover:text-[#E0A15C]"
            >
              Menu
            </Link>

            <Link
              href="/#about"
              className="hover:text-[#E0A15C]"
            >
              About
            </Link>

            <Link
              href="/#contact"
              className="hover:text-[#E0A15C]"
            >
              Contact
            </Link>

          </nav>

        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-[#888078]">

          &copy; {new Date().getFullYear()} Velvet & Flame.
          All rights reserved.

        </div>

      </footer>

    </main>
  );
}