import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Headphones,
  PackageSearch,
  Search,
  ShieldCheck,
  Smartphone,
  Truck,
  Wrench,
} from "lucide-react";
import { productsQuery } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import cover from "@/assets/store-cover.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mobile Unique | فروش و تعمیر موبایل" },
      {
        name: "description",
        content: "خرید گوشی و لوازم جانبی، استعلام قیمت تعمیر، ثبت و پیگیری تعمیرات موبایل",
      },
      { property: "og:title", content: "Mobile Unique | فروش و تعمیر موبایل" },
      { property: "og:description", content: "خرید گوشی و لوازم جانبی و تعمیرات تخصصی موبایل" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery()),
  component: Index,
});

const quick = [
  { to: "/shop", search: { c: "phone" }, label: "گوشی موبایل", icon: Smartphone },
  { to: "/shop", search: { c: "accessory" }, label: "لوازم جانبی", icon: Headphones },
  { to: "/repair", search: {}, label: "قیمت تعمیرات", icon: Wrench },
  { to: "/track", search: {}, label: "پیگیری تعمیر", icon: PackageSearch },
] as const;

function Index() {
  const { data } = useSuspenseQuery(productsQuery());
  return (
    <div>
      <header className="flex items-center justify-between px-5 py-4">
        <div>
          <p dir="ltr" className="text-xl font-extrabold text-primary">
            Mobile <span className="text-coral">Unique</span>
            <span className="text-coral">.</span>
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">دنیای موبایل، به سبک شما</p>
        </div>
        <Button asChild variant="secondary" size="icon" aria-label="جستجوی محصولات">
          <Link to="/shop">
            <Search />
          </Link>
        </Button>
      </header>
      <section className="store-cover text-primary-foreground">
        <img
          src={cover.url}
          alt="گوشی‌های پرچم‌دار در Mobile Unique"
          fetchPriority="high"
          className="store-cover-image"
        />
        <div className="store-cover-content">
          <span className="mb-3 text-[10px] font-semibold text-accent">
            انتخابی متفاوت، تجربه‌ای خاص
          </span>
          <h1>Mobile Unique</h1>
          <p className="mt-2 text-sm leading-6">
            گوشی جدید،
            <br />
            حال خوبِ تازه.
          </p>
          <Button asChild variant="accent" className="mt-5 rounded-full px-4">
            <Link to="/shop">
              شروع خرید <ArrowLeft />
            </Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-4 gap-2 px-4 pt-5">
        {quick.map((q) => (
          <Link
            key={q.label}
            to={q.to}
            search={q.search}
            className="flex flex-col items-center gap-2 px-1 text-center text-[11px] font-semibold"
          >
            <span className="flex size-12 items-center justify-center rounded-lg border bg-card">
              <q.icon className="size-5 text-primary" />
            </span>
            {q.label}
          </Link>
        ))}
      </section>

      <Link
        to="/repair/request"
        className="mx-4 mt-5 flex items-center gap-3 rounded-lg bg-primary p-4 text-primary-foreground"
      >
        <Truck className="size-7 shrink-0 text-accent" />
        <div className="min-w-0">
          <p className="font-bold">ارسال گوشی برای تعمیر</p>
          <p className="text-xs opacity-80">ثبت درخواست دریافت گوشی از درب منزل</p>
        </div>
      </Link>

      <section className="px-4 pt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">منتخب‌های یونیک</h2>
          <Link to="/shop" className="text-sm font-semibold text-primary">
            مشاهده همه ←
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {data
            .filter((p) => p.category === "phone")
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
        </div>
      </section>
      <section className="mt-6 border-y bg-card px-4 py-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-primary" />
          <h2 className="font-extrabold">موبایلت رو به متخصص بسپار</h2>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          از تعویض باتری تا تعمیر برد؛ هزینه را استعلام کن و وضعیت تعمیر را لحظه‌به‌لحظه ببین.
        </p>
        <Button asChild variant="outline" className="mt-3">
          <Link to="/repair">
            استعلام قیمت تعمیر <ArrowLeft />
          </Link>
        </Button>
      </section>
      <footer className="flex items-center justify-between px-5 pt-6 text-xs text-muted-foreground">
        <span>موبایل یونیک · فروش و تعمیرات</span>
        <Link to="/admin">ورود مدیریت</Link>
      </footer>
    </div>
  );
}
