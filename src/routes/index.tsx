import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Headphones, PackageSearch, Smartphone, Truck, Wrench } from "lucide-react";
import { productsQuery } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mobile Unique | فروش و تعمیر موبایل" },
      { name: "description", content: "خرید گوشی و لوازم جانبی، استعلام قیمت تعمیر، ثبت و پیگیری تعمیرات موبایل" },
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
      <section className="bg-hero rounded-b-[2rem] px-5 pt-8 pb-10 text-primary-foreground">
        <p className="text-sm font-bold tracking-widest text-accent">MOBILE UNIQUE</p>
        <h1 className="mt-2 text-3xl leading-tight font-extrabold">گوشی‌ات رو<br />خاص انتخاب کن.</h1>
        <p className="mt-3 max-w-xs text-sm opacity-80">فروش گوشی و لوازم جانبی اصل، به‌همراه تعمیرات تخصصی با گارانتی.</p>
        <div className="mt-6 flex gap-2">
          <Link to="/shop" className="rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-foreground">مشاهده فروشگاه</Link>
          <Link to="/repair/request" className="rounded-full border border-primary-foreground/30 px-5 py-2.5 text-sm font-bold">ثبت تعمیر</Link>
        </div>
      </section>

      <section className="-mt-6 grid grid-cols-4 gap-2 px-4">
        {quick.map((q) => (
          <Link key={q.label} to={q.to} search={q.search} className="shadow-card flex flex-col items-center gap-2 rounded-2xl bg-card px-1 py-3 text-center text-[11px] font-semibold">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary"><q.icon className="size-5 text-primary" /></span>
            {q.label}
          </Link>
        ))}
      </section>

      <Link to="/repair/request" className="mx-4 mt-5 flex items-center gap-3 rounded-2xl bg-accent p-4 text-accent-foreground">
        <Truck className="size-8 shrink-0" />
        <div className="min-w-0">
          <p className="font-bold">ارسال گوشی برای تعمیر</p>
          <p className="text-xs opacity-80">پیک ما گوشی را از درب منزل تحویل می‌گیرد.</p>
        </div>
      </Link>

      <section className="px-4 pt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">جدیدترین محصولات</h2>
          <Link to="/shop" className="text-sm font-semibold text-primary">همه</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.slice(0, 6).map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>
    </div>
  );
}
