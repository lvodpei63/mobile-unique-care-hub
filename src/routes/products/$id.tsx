import { Button } from "@/components/ui/button";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { productQuery } from "@/lib/queries";
import { ProductThumb } from "@/components/ProductCard";
import { useCart } from "@/lib/cart";
import { toman } from "@/lib/format";

export const Route = createFileRoute("/products/$id")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!p) throw notFound();
    return { name: p.name, description: p.description };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} | Mobile Unique` },
          { name: "description", content: loaderData.description },
          { property: "og:title", content: loaderData.name },
          { property: "og:description", content: loaderData.description },
          { property: "og:type", content: "product" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "محصول | Mobile Unique" }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: () => <p className="p-8 text-center">خطا در بارگذاری محصول.</p>,
  notFoundComponent: () => <p className="p-8 text-center">این محصول پیدا نشد.</p>,
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { data: p } = useSuspenseQuery(productQuery(id));
  const cart = useCart();
  if (!p) return null;
  return (
    <div className="px-4 pt-4">
      <Link
        to="/shop"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground"
      >
        <ChevronRight className="size-4" />
        بازگشت
      </Link>
      <ProductThumb p={p} big />
      <p className="mt-4 text-sm text-muted-foreground">{p.brand}</p>
      <h1 className="text-2xl font-extrabold">{p.name}</h1>
      <p className="mt-3 leading-7 text-foreground/80">{p.description}</p>
      <p className="mt-2 text-sm">
        {p.stock > 0 ? (
          <span className="text-success">موجود در انبار</span>
        ) : (
          <span className="text-destructive">ناموجود</span>
        )}
      </p>
      <div className="fixed inset-x-0 bottom-[68px] z-30 border-t bg-card px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div>
            {p.old_price ? (
              <p className="text-xs text-muted-foreground line-through">{toman(p.old_price)}</p>
            ) : null}
            <p className="text-lg font-extrabold">{toman(p.price)}</p>
          </div>
          <Button
            variant="unstyled"
            size="unstyled"
            disabled={p.stock <= 0}
            onClick={() => {
              cart.add({ id: p.id, name: p.name, price: p.price });
              toast.success("به سبد خرید اضافه شد");
            }}
            className="rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground disabled:opacity-40"
          >
            افزودن به سبد
          </Button>
        </div>
      </div>
    </div>
  );
}
