import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { productsQuery } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";
import { PageHeader } from "@/components/AppShell";

export const Route = createFileRoute("/shop")({
  validateSearch: z.object({ c: z.string().optional(), q: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "فروشگاه | Mobile Unique" },
      { name: "description", content: "خرید گوشی موبایل و لوازم جانبی اصل" },
      { property: "og:title", content: "فروشگاه | Mobile Unique" },
      { property: "og:description", content: "خرید گوشی موبایل و لوازم جانبی اصل" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery()),
  component: Shop,
});

const cats = [
  { c: undefined, label: "همه" },
  { c: "phone", label: "گوشی" },
  { c: "accessory", label: "لوازم جانبی" },
];

function Shop() {
  const { c, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(productsQuery());
  const list = data.filter(
    (p) =>
      (!c || p.category === c) &&
      (!q || `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div>
      <PageHeader title="فروشگاه" subtitle="گوشی و لوازم جانبی اصل با ضمانت" />
      <div className="px-4 pt-4">
        <input
          value={q ?? ""}
          onChange={(e) =>
            navigate({
              to: ".",
              search: (prev) => ({ ...prev, q: e.target.value || undefined }),
              replace: true,
            })
          }
          placeholder="جستجوی محصول یا برند…"
          className="w-full rounded-lg border bg-card px-4 py-3 text-sm outline-hidden focus:ring-2 focus:ring-ring"
        />
        <div className="mt-3 flex gap-2">
          {cats.map((x) => (
            <Link
              key={x.label}
              to="/shop"
              search={(prev) => ({ ...prev, c: x.c })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${c === x.c ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            >
              {x.label}
            </Link>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
        {list.length === 0 && (
          <p className="py-10 text-center text-muted-foreground">محصولی پیدا نشد.</p>
        )}
      </div>
    </div>
  );
}
