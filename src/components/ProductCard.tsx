import { Button } from "@/components/ui/button";
import { productImage } from "@/lib/product-media";
import { Link } from "@tanstack/react-router";
import { Headphones, Plus, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { toman } from "@/lib/format";
import type { Database } from "@/integrations/supabase/types";

type Product = Database["public"]["Tables"]["products"]["Row"];

export function ProductThumb({ p, big }: { p: Product; big?: boolean }) {
  const image = productImage(p);
  const Icon = p.category === "phone" ? Smartphone : Headphones;
  return (
    <div className={`product-picture ${big ? "product-picture-large" : ""}`}>
      {image ? (
        <img src={image} alt={p.name} loading={big ? "eager" : "lazy"} />
      ) : (
        <Icon
          className={big ? "size-28 text-primary/70" : "size-14 text-primary/60"}
          strokeWidth={1.3}
        />
      )}
    </div>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const cart = useCart();
  return (
    <div className="product-card flex flex-col gap-2 rounded-lg border bg-card p-2.5">
      <Link to="/products/$id" params={{ id: p.id }}>
        <ProductThumb p={p} />
        <p className="mt-2 line-clamp-2 min-h-10 text-sm font-semibold leading-5">{p.name}</p>
        <p className="text-xs text-muted-foreground">{p.brand}</p>
      </Link>
      <div className="mt-auto flex items-end justify-between gap-1">
        <div className="min-w-0">
          {p.old_price ? (
            <p className="text-[11px] text-muted-foreground line-through">{toman(p.old_price)}</p>
          ) : null}
          <p className="truncate text-xs font-bold sm:text-sm">{toman(p.price)}</p>
        </div>
        <Button
          variant="unstyled"
          size="unstyled"
          aria-label={`افزودن ${p.name} به سبد`}
          disabled={p.stock <= 0}
          onClick={() => {
            cart.add({ id: p.id, name: p.name, price: p.price });
            toast.success("به سبد خرید اضافه شد");
          }}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground disabled:opacity-40"
        >
          <Plus className="size-5" />
        </Button>
      </div>
    </div>
  );
}
