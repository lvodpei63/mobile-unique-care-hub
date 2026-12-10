import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { isValidIranMobile, normalizeDigits, toman } from "@/lib/format";
import { PageHeader } from "@/components/AppShell";
import { Field, inputCls } from "@/components/Field";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "سبد خرید | Mobile Unique" },
      { name: "description", content: "سبد خرید و ثبت سفارش" },
      { property: "og:title", content: "سبد خرید | Mobile Unique" },
      { property: "og:description", content: "سبد خرید و ثبت سفارش" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const [form, setForm] = useState({ name: "", phone: "", city: "", address: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !isValidIranMobile(form.phone) || !form.address.trim()) {
      toast.error("نام، شماره موبایل معتبر (۰۹…) و آدرس را وارد کنید");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("create_order", {
      _name: form.name.trim(),
      _phone: normalizeDigits(form.phone).trim(),
      _city: form.city.trim(),
      _address: form.address.trim(),
      _note: form.note.trim(),
      _items: cart.items.map((i) => ({ id: i.id, qty: i.qty })),
    });
    setBusy(false);
    if (error) {
      toast.error("ثبت سفارش انجام نشد؛ موجودی و اطلاعات ارسال را بررسی کنید");
      return;
    }
    cart.clear();
    setDone(true);
  }

  if (done)
    return (
      <div>
        <PageHeader title="سفارش ثبت شد" />
        <div className="p-6 text-center">
          <p className="text-lg font-bold">سفارش شما با موفقیت ثبت شد ✓</p>
          <p className="mt-2 text-muted-foreground">
            همکاران ما برای تأیید و هماهنگی ارسال با شما تماس می‌گیرند.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground"
          >
            ادامه خرید
          </Link>
        </div>
      </div>
    );

  return (
    <div>
      <PageHeader title="سبد خرید" />
      <div className="px-4 pt-4">
        {cart.items.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-muted-foreground">سبد خرید شما خالی است.</p>
            <Link
              to="/shop"
              className="mt-4 inline-block rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground"
            >
              رفتن به فروشگاه
            </Link>
          </div>
        ) : (
          <>
            <ul className="space-y-2">
              {cart.items.map((i) => (
                <li
                  key={i.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg bg-card p-3 shadow-card"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{i.name}</p>
                    <p className="text-sm text-muted-foreground">{toman(i.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="unstyled"
                      size="unstyled"
                      aria-label="افزایش"
                      onClick={() => cart.setQty(i.id, i.qty + 1)}
                      className="flex size-8 items-center justify-center rounded-full bg-secondary"
                    >
                      <Plus className="size-4" />
                    </Button>
                    <span className="w-5 text-center font-bold">
                      {i.qty.toLocaleString("fa-IR")}
                    </span>
                    <Button
                      variant="unstyled"
                      size="unstyled"
                      aria-label="کاهش"
                      onClick={() => cart.setQty(i.id, i.qty - 1)}
                      className="flex size-8 items-center justify-center rounded-full bg-secondary"
                    >
                      <Minus className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between rounded-lg bg-primary p-4 text-primary-foreground">
              <span>جمع کل</span>
              <span className="font-extrabold">{toman(cart.total)}</span>
            </div>
            <form onSubmit={submit} className="mt-5 space-y-3">
              <h2 className="font-extrabold">اطلاعات ارسال</h2>
              <Field label="نام و نام خانوادگی">
                <input
                  className={inputCls}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="شماره موبایل">
                <input
                  className={inputCls}
                  inputMode="tel"
                  placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </Field>
              <Field label="شهر">
                <input
                  className={inputCls}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </Field>
              <Field label="آدرس کامل">
                <textarea
                  className={inputCls}
                  rows={3}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </Field>
              <Field label="توضیحات (اختیاری)">
                <input
                  className={inputCls}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </Field>
              <Button
                variant="unstyled"
                size="unstyled"
                disabled={busy}
                className="w-full rounded-full bg-accent py-3.5 font-extrabold text-accent-foreground disabled:opacity-50"
              >
                {busy ? "در حال ثبت…" : "ثبت سفارش"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                پرداخت پس از تماس و تأیید سفارش انجام می‌شود.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
