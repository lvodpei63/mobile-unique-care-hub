import { RepairPriceEditor } from "@/components/RepairPriceEditor";
import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { normalizeDigits, orderStatus, repairStatus, toman } from "@/lib/format";
import { Field, inputCls } from "@/components/Field";
import { emailConfirmationRedirect } from "@/lib/auth-redirect";
import { useServerFn } from "@tanstack/react-start";
import { checkAdminAccess } from "@/lib/admin-access.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "پنل مدیریت | Mobile Unique" },
      { name: "description", content: "پنل مدیریت فروشگاه" },
      { property: "og:title", content: "پنل مدیریت | Mobile Unique" },
      { property: "og:description", content: "پنل مدیریت فروشگاه" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Tables = Database["public"]["Tables"];
type Product = Tables["products"]["Row"];

function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setReady(true);
    });
    supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { session, ready };
}

function AdminPage() {
  const { session, ready } = useSession();
  const checkAccess = useServerFn(checkAdminAccess);
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
  }
  const role = useQuery({
    queryKey: ["is-admin", session?.user.id],
    enabled: !!session,
    queryFn: () => checkAccess(),
  });
  if (!ready) return <p className="p-8 text-center text-muted-foreground">در حال بارگذاری…</p>;
  if (!session) return <Login />;
  if (role.isLoading)
    return <p className="p-8 text-center text-muted-foreground">در حال بررسی دسترسی…</p>;
  if (role.isError)
    return (
      <div className="p-8 text-center">
        <p>بررسی دسترسی انجام نشد؛ اتصال را بررسی کنید.</p>
        <Button onClick={() => role.refetch()} className="mt-4">تلاش مجدد</Button>
        <Button onClick={signOut} variant="secondary" className="mt-4 ms-2">خروج</Button>
      </div>
    );
  if (!role.data)
    return (
      <div className="p-8 text-center">
        <p>این حساب دسترسی مدیریت ندارد.</p>
        <Button
          variant="unstyled"
          size="unstyled"
          onClick={signOut}
          className="mt-4 rounded-full bg-secondary px-5 py-2"
        >
          خروج
        </Button>
      </div>
    );
  return <Dashboard email={session.user.email ?? ""} onSignOut={signOut} />;
}

function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("ورود انجام نشد؛ ایمیل، رمز عبور و تأیید ایمیل را بررسی کنید");
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: emailConfirmationRedirect },
      });
      if (error) toast.error("ثبت‌نام انجام نشد: " + error.message);
      else toast.success("ایمیل تأیید ارسال شد؛ لینک داخل ایمیل را بزنید");
    }
    setBusy(false);
  }
  return (
    <div className="px-5 pt-12">
      <p className="text-sm font-bold tracking-widest text-primary">MOBILE UNIQUE</p>
      <h1 className="mb-6 text-2xl font-extrabold">ورود به پنل مدیریت</h1>
      <form onSubmit={submit} className="space-y-3">
        <Field label="ایمیل">
          <input
            dir="ltr"
            type="email"
            className={inputCls}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="رمز عبور">
          <input
            dir="ltr"
            type="password"
            className={inputCls}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button
          variant="unstyled"
          size="unstyled"
          disabled={busy}
          className="w-full rounded-full bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-50"
        >
          {mode === "in" ? "ورود" : "ساخت حساب"}
        </Button>
      </form>
      <Button
        variant="unstyled"
        size="unstyled"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
        className="mt-4 w-full text-sm text-muted-foreground"
      >
        {mode === "in" ? "حساب ندارید؟ ساخت حساب" : "حساب دارید؟ ورود"}
      </Button>
      <Link to="/" className="mt-6 block text-center text-sm text-primary">
        بازگشت به فروشگاه
      </Link>
    </div>
  );
}

const tabs = [
  { k: "repairs", label: "تعمیرات" },
  { k: "orders", label: "سفارش‌ها" },
  { k: "products", label: "محصولات" },
  { k: "prices", label: "تعرفه تعمیر" },
  { k: "customers", label: "مشتریان" },
] as const;
type TabKey = (typeof tabs)[number]["k"];

function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => Promise<void> }) {
  const [tab, setTab] = useState<TabKey>("repairs");
  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold">پنل مدیریت</h1>
          <p className="truncate text-xs text-muted-foreground" dir="ltr">
            {email}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/" className="rounded-full bg-secondary px-3 py-2 text-sm">
            فروشگاه
          </Link>
          <Button
            variant="unstyled"
            size="unstyled"
            aria-label="خروج"
            onClick={onSignOut}
            className="rounded-full bg-secondary p-2"
          >
            <LogOut className="size-5" />
          </Button>
        </div>
      </div>
      <Stats />
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <Button
            variant="unstyled"
            size="unstyled"
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === t.k ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
          >
            {t.label}
          </Button>
        ))}
      </div>
      <div className="mt-4">
        {tab === "repairs" && <RepairsAdmin />}
        {tab === "orders" && <OrdersAdmin />}
        {tab === "products" && <ProductsAdmin />}
        {tab === "prices" && <PricesAdmin />}
        {tab === "customers" && <CustomersAdmin />}
      </div>
    </div>
  );
}

function useTable<T extends keyof Tables>(table: T) {
  return useQuery({
    queryKey: ["admin", table],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as unknown as Tables[T]["Row"][];
    },
  });
}

function Stats() {
  const orders = useTable("orders");
  const repairs = useTable("repairs");
  const open =
    repairs.data?.filter((r) => !["delivered", "cancelled"].includes(r.status)).length ?? 0;
  const pending = orders.data?.filter((o) => o.status === "pending").length ?? 0;
  const sales =
    orders.data?.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0) ?? 0;
  const items = [
    { l: "تعمیرات باز", v: open.toLocaleString("fa-IR") },
    { l: "سفارش جدید", v: pending.toLocaleString("fa-IR") },
    { l: "مجموع فروش", v: toman(sales) },
  ];
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {items.map((i) => (
        <div key={i.l} className="bg-hero rounded-lg p-3 text-primary-foreground">
          <p className="text-[11px] opacity-80">{i.l}</p>
          <p className="mt-1 truncate text-sm font-extrabold">{i.v}</p>
        </div>
      ))}
    </div>
  );
}

function useUpdate<T extends keyof Tables>(table: T) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Tables[T]["Update"] }) => {
      const { error } = await supabase
        .from(table)
        .update(patch as never)
        .eq("id" as never, id as never);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["repair_prices"] });
      toast.success("ذخیره شد");
    },
    onError: () => toast.error("ذخیره نشد"),
  });
}

function RepairsAdmin() {
  const { data, isLoading } = useTable("repairs");
  const upd = useUpdate("repairs");
  if (isLoading) return <p className="text-muted-foreground">در حال بارگذاری…</p>;
  if (!data?.length) return <p className="text-muted-foreground">درخواست تعمیری ثبت نشده.</p>;
  return (
    <ul className="space-y-3">
      {data.map((r) => (
        <li key={r.id} className="rounded-lg bg-card p-4 shadow-card">
          <div className="flex justify-between gap-2 text-sm">
            <span className="font-bold">
              {r.customer_name} · <span dir="ltr">{r.phone}</span>
            </span>
            <span dir="ltr" className="text-muted-foreground">
              {r.tracking_code}
            </span>
          </div>
          <p className="mt-1 text-sm">
            {r.brand} {r.model} — {r.issue}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {r.delivery_method === "courier" ? `ارسال با پیک: ${r.address}` : "تحویل حضوری"} ·{" "}
            {new Date(r.created_at).toLocaleDateString("fa-IR")}
          </p>
          <RepairEditor r={r} onSave={(patch) => upd.mutate({ id: r.id, patch })} />
        </li>
      ))}
    </ul>
  );
}

function RepairEditor({
  r,
  onSave,
}: {
  r: Tables["repairs"]["Row"];
  onSave: (p: Tables["repairs"]["Update"]) => void;
}) {
  const [status, setStatus] = useState(r.status);
  const [price, setPrice] = useState(r.estimated_price?.toString() ?? "");
  const [note, setNote] = useState(r.admin_note);
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <select
        aria-label="وضعیت"
        className={inputCls}
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        {Object.entries(repairStatus).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <input
        aria-label="هزینه"
        className={inputCls}
        inputMode="numeric"
        placeholder="هزینه (تومان)"
        value={price}
        onChange={(e) => setPrice(normalizeDigits(e.target.value).replace(/\D/g, ""))}
      />
      <input
        aria-label="یادداشت برای مشتری"
        className={`${inputCls} col-span-2`}
        placeholder="یادداشت برای مشتری"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <Button
        variant="unstyled"
        size="unstyled"
        onClick={() =>
          onSave({ status, estimated_price: price ? Number(price) : null, admin_note: note })
        }
        className="col-span-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground"
      >
        ذخیره تغییرات
      </Button>
    </div>
  );
}

function OrdersAdmin() {
  const { data, isLoading } = useTable("orders");
  const upd = useUpdate("orders");
  if (isLoading) return <p className="text-muted-foreground">در حال بارگذاری…</p>;
  if (!data?.length) return <p className="text-muted-foreground">سفارشی ثبت نشده.</p>;
  return (
    <ul className="space-y-3">
      {data.map((o) => {
        const items = Array.isArray(o.items) ? (o.items as { name?: string; qty?: number }[]) : [];
        return (
          <li key={o.id} className="rounded-lg bg-card p-4 shadow-card">
            <div className="flex justify-between gap-2 text-sm">
              <span className="font-bold">
                {o.customer_name} · <span dir="ltr">{o.phone}</span>
              </span>
              <span className="text-muted-foreground">
                {new Date(o.created_at).toLocaleDateString("fa-IR")}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {o.city} — {o.address}
            </p>
            <ul className="mt-2 text-sm">
              {items.map((i, idx) => (
                <li key={idx}>
                  • {i.name} × {(i.qty ?? 1).toLocaleString("fa-IR")}
                </li>
              ))}
            </ul>
            {o.note && <p className="mt-1 text-xs">توضیحات: {o.note}</p>}
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <select
                aria-label="وضعیت سفارش"
                className={inputCls}
                value={o.status}
                onChange={(e) => upd.mutate({ id: o.id, patch: { status: e.target.value } })}
              >
                {Object.entries(orderStatus).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <span className="font-extrabold">{toman(o.total)}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const emptyProduct = {
  name: "",
  brand: "",
  category: "phone",
  price: "",
  old_price: "",
  stock: "1",
  image_url: "",
  description: "",
  active: true,
};

function ProductsAdmin() {
  const { data, isLoading } = useTable("products");
  const qc = useQueryClient();
  const [edit, setEdit] = useState<{ id: string | null; f: typeof emptyProduct } | null>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  async function save() {
    if (!edit) return;
    const f = edit.f;
    if (!f.name.trim() || !f.price) {
      toast.error("نام و قیمت لازم است");
      return;
    }
    const row = {
      name: f.name.trim(),
      brand: f.brand.trim(),
      category: f.category,
      price: Number(f.price),
      old_price: f.old_price ? Number(f.old_price) : null,
      stock: Number(f.stock || 0),
      image_url: f.image_url.trim() || null,
      description: f.description,
      active: f.active,
    };
    const { error } = edit.id
      ? await supabase.from("products").update(row).eq("id", edit.id)
      : await supabase.from("products").insert(row);
    if (error) {
      toast.error("ذخیره نشد");
      return;
    }
    toast.success("ذخیره شد");
    setEdit(null);
    refresh();
  }
  async function remove(p: Product) {
    if (!confirm(`«${p.name}» حذف شود؟`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) toast.error("حذف نشد");
    else refresh();
  }

  if (edit) {
    const f = edit.f;
    const set = (patch: Partial<typeof emptyProduct>) =>
      setEdit({ ...edit, f: { ...f, ...patch } });
    const num = (v: string) => normalizeDigits(v).replace(/\D/g, "");
    return (
      <div className="space-y-3">
        <h2 className="font-extrabold">{edit.id ? "ویرایش محصول" : "محصول جدید"}</h2>
        <Field label="نام محصول">
          <input
            className={inputCls}
            value={f.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="برند">
            <input
              className={inputCls}
              value={f.brand}
              onChange={(e) => set({ brand: e.target.value })}
            />
          </Field>
          <Field label="دسته">
            <select
              className={inputCls}
              value={f.category}
              onChange={(e) => set({ category: e.target.value })}
            >
              <option value="phone">گوشی</option>
              <option value="accessory">لوازم جانبی</option>
            </select>
          </Field>
          <Field label="قیمت (تومان)">
            <input
              className={inputCls}
              inputMode="numeric"
              value={f.price}
              onChange={(e) => set({ price: num(e.target.value) })}
            />
          </Field>
          <Field label="قیمت قبل (اختیاری)">
            <input
              className={inputCls}
              inputMode="numeric"
              value={f.old_price}
              onChange={(e) => set({ old_price: num(e.target.value) })}
            />
          </Field>
          <Field label="موجودی">
            <input
              className={inputCls}
              inputMode="numeric"
              value={f.stock}
              onChange={(e) => set({ stock: num(e.target.value) })}
            />
          </Field>
          <Field label="نمایش در فروشگاه">
            <select
              className={inputCls}
              value={f.active ? "1" : "0"}
              onChange={(e) => set({ active: e.target.value === "1" })}
            >
              <option value="1">فعال</option>
              <option value="0">مخفی</option>
            </select>
          </Field>
        </div>
        <Field label="لینک تصویر (اختیاری)">
          <input
            dir="ltr"
            className={inputCls}
            value={f.image_url}
            onChange={(e) => set({ image_url: e.target.value })}
          />
        </Field>
        <Field label="توضیحات">
          <textarea
            className={inputCls}
            rows={3}
            value={f.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="unstyled"
            size="unstyled"
            onClick={save}
            className="rounded-full bg-primary py-3 font-bold text-primary-foreground"
          >
            ذخیره
          </Button>
          <Button
            variant="unstyled"
            size="unstyled"
            onClick={() => setEdit(null)}
            className="rounded-full bg-secondary py-3 font-bold"
          >
            انصراف
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Button
        variant="unstyled"
        size="unstyled"
        onClick={() => setEdit({ id: null, f: emptyProduct })}
        className="mb-3 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-bold text-accent-foreground"
      >
        <Plus className="size-5" />
        افزودن محصول
      </Button>
      {isLoading && <p className="text-muted-foreground">در حال بارگذاری…</p>}
      <ul className="space-y-2">
        {data?.map((p) => (
          <li
            key={p.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-card p-3 shadow-card"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {p.name} {!p.active && <span className="text-xs text-destructive">(مخفی)</span>}
              </p>
              <p className="text-xs text-muted-foreground">
                {toman(p.price)} · موجودی {p.stock.toLocaleString("fa-IR")}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="unstyled"
                size="unstyled"
                aria-label="ویرایش"
                onClick={() =>
                  setEdit({
                    id: p.id,
                    f: {
                      name: p.name,
                      brand: p.brand,
                      category: p.category,
                      price: String(p.price),
                      old_price: p.old_price ? String(p.old_price) : "",
                      stock: String(p.stock),
                      image_url: p.image_url ?? "",
                      description: p.description,
                      active: p.active,
                    },
                  })
                }
                className="rounded-full bg-secondary p-2"
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="unstyled"
                size="unstyled"
                aria-label="حذف"
                onClick={() => remove(p)}
                className="rounded-full bg-secondary p-2 text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PricesAdmin() {
  const { data } = useTable("repair_prices");
  const qc = useQueryClient();
  const [f, setF] = useState({ brand: "", model: "", service: "", price: "", duration: "" });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["repair_prices"] });
  };
  async function add() {
    if (!f.brand || !f.model || !f.service || !f.price) {
      toast.error("همه فیلدها را پر کنید");
      return;
    }
    const { error } = await supabase.from("repair_prices").insert({ ...f, price: Number(f.price) });
    if (error) toast.error("ذخیره نشد");
    else {
      setF({ brand: "", model: "", service: "", price: "", duration: "" });
      refresh();
    }
  }
  async function remove(id: string) {
    const { error } = await supabase.from("repair_prices").delete().eq("id", id);
    if (error) toast.error("حذف نشد");
    else refresh();
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-card p-3 shadow-card">
        <input
          className={inputCls}
          placeholder="برند"
          value={f.brand}
          onChange={(e) => setF({ ...f, brand: e.target.value })}
        />
        <input
          className={inputCls}
          placeholder="مدل"
          value={f.model}
          onChange={(e) => setF({ ...f, model: e.target.value })}
        />
        <input
          className={`${inputCls} col-span-2`}
          placeholder="نوع خدمت (مثلاً تعویض باتری)"
          value={f.service}
          onChange={(e) => setF({ ...f, service: e.target.value })}
        />
        <input
          className={inputCls}
          inputMode="numeric"
          placeholder="قیمت (تومان)"
          value={f.price}
          onChange={(e) =>
            setF({ ...f, price: normalizeDigits(e.target.value).replace(/\D/g, "") })
          }
        />
        <input
          className={inputCls}
          placeholder="زمان انجام"
          value={f.duration}
          onChange={(e) => setF({ ...f, duration: e.target.value })}
        />
        <Button
          variant="unstyled"
          size="unstyled"
          onClick={add}
          className="col-span-2 rounded-full bg-accent py-2.5 font-bold text-accent-foreground"
        >
          افزودن تعرفه
        </Button>
      </div>
      <ul className="mt-3 space-y-2">
        {data?.map((r) => (
          <RepairPriceEditor key={r.id} row={r} />
        ))}
      </ul>
    </div>
  );
}

function CustomersAdmin() {
  const orders = useTable("orders");
  const repairs = useTable("repairs");
  const map = new Map<
    string,
    { name: string; phone: string; orders: number; repairs: number; spent: number }
  >();
  for (const o of orders.data ?? []) {
    const c = map.get(o.phone) ?? {
      name: o.customer_name,
      phone: o.phone,
      orders: 0,
      repairs: 0,
      spent: 0,
    };
    c.orders++;
    if (o.status !== "cancelled") c.spent += o.total;
    map.set(o.phone, c);
  }
  for (const r of repairs.data ?? []) {
    const c = map.get(r.phone) ?? {
      name: r.customer_name,
      phone: r.phone,
      orders: 0,
      repairs: 0,
      spent: 0,
    };
    c.repairs++;
    map.set(r.phone, c);
  }
  const list = [...map.values()];
  if (!list.length) return <p className="text-muted-foreground">هنوز مشتری‌ای ثبت نشده.</p>;
  return (
    <ul className="space-y-2">
      {list.map((c) => (
        <li
          key={c.phone}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-card p-3 shadow-card"
        >
          <div className="min-w-0">
            <p className="truncate font-semibold">{c.name}</p>
            <a href={`tel:${c.phone}`} dir="ltr" className="text-xs text-primary">
              {c.phone}
            </a>
          </div>
          <div className="text-left text-xs text-muted-foreground">
            <p>
              {c.orders.toLocaleString("fa-IR")} سفارش · {c.repairs.toLocaleString("fa-IR")} تعمیر
            </p>
            <p className="font-bold text-foreground">{toman(c.spent)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
