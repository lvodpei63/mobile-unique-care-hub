import { Button } from "@/components/ui/button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isValidIranMobile, normalizeDigits } from "@/lib/format";
import { PageHeader } from "@/components/AppShell";
import { Field, inputCls } from "@/components/Field";

export const Route = createFileRoute("/repair/request")({
  head: () => ({
    meta: [
      { title: "ثبت درخواست تعمیر | Mobile Unique" },
      { name: "description", content: "ثبت آنلاین درخواست تعمیر و ارسال گوشی با پیک" },
      { property: "og:title", content: "ثبت درخواست تعمیر | Mobile Unique" },
      { property: "og:description", content: "ثبت آنلاین درخواست تعمیر و ارسال گوشی با پیک" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RepairRequest,
});

function RepairRequest() {
  const [f, setF] = useState({
    name: "",
    phone: "",
    brand: "Samsung",
    model: "",
    issue: "",
    method: "in_store",
    address: "",
  });
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !f.name.trim() ||
      !isValidIranMobile(f.phone) ||
      !f.model.trim() ||
      !f.issue.trim() ||
      (f.method === "courier" && !f.address.trim())
    ) {
      toast.error("لطفاً همه فیلدهای لازم را درست پر کنید");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("create_repair", {
      _name: f.name.trim(),
      _phone: normalizeDigits(f.phone).trim(),
      _brand: f.brand,
      _model: f.model.trim(),
      _issue: f.issue.trim(),
      _method: f.method,
      _address: f.address.trim(),
    });
    setBusy(false);
    if (error || !data) {
      toast.error("ثبت درخواست انجام نشد");
      return;
    }
    setCode(data);
  }

  if (code)
    return (
      <div>
        <PageHeader title="درخواست ثبت شد" />
        <div className="p-6 text-center">
          <p className="text-muted-foreground">کد پیگیری شما:</p>
          <p className="my-3 text-4xl font-extrabold tracking-widest" dir="ltr">
            {code}
          </p>
          <p className="text-sm text-muted-foreground">
            این کد را نگه دارید. با کد پیگیری و شماره موبایل می‌توانید وضعیت تعمیر را ببینید.
          </p>
          <Link
            to="/track"
            search={{ code }}
            className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground"
          >
            پیگیری وضعیت
          </Link>
        </div>
      </div>
    );

  return (
    <div>
      <PageHeader title="ثبت درخواست تعمیر" subtitle="حضوری بیاورید یا پیک بفرستیم" />
      <form onSubmit={submit} className="space-y-3 px-4 pt-4">
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "in_store", label: "تحویل حضوری", icon: Store },
            { v: "courier", label: "ارسال با پیک", icon: Truck },
          ].map((m) => (
            <Button
              variant="unstyled"
              size="unstyled"
              type="button"
              key={m.v}
              onClick={() => setF({ ...f, method: m.v })}
              className={`flex flex-col items-center gap-1 rounded-lg border-2 p-3 text-sm font-bold ${f.method === m.v ? "border-primary bg-secondary" : "border-transparent bg-card"}`}
            >
              <m.icon className="size-6" />
              {m.label}
            </Button>
          ))}
        </div>
        <Field label="نام و نام خانوادگی">
          <input
            className={inputCls}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </Field>
        <Field label="شماره موبایل">
          <input
            className={inputCls}
            inputMode="tel"
            placeholder="۰۹۱۲۱۲۳۴۵۶۷"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="برند">
            <select
              className={inputCls}
              value={f.brand}
              onChange={(e) => setF({ ...f, brand: e.target.value })}
            >
              {["Samsung", "Apple", "Xiaomi", "Huawei", "Nokia", "سایر"].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Field>
          <Field label="مدل">
            <input
              className={inputCls}
              placeholder="مثلاً A55"
              value={f.model}
              onChange={(e) => setF({ ...f, model: e.target.value })}
            />
          </Field>
        </div>
        <Field label="شرح مشکل">
          <textarea
            className={inputCls}
            rows={3}
            value={f.issue}
            onChange={(e) => setF({ ...f, issue: e.target.value })}
          />
        </Field>
        {f.method === "courier" && (
          <Field label="آدرس دریافت گوشی">
            <textarea
              className={inputCls}
              rows={2}
              value={f.address}
              onChange={(e) => setF({ ...f, address: e.target.value })}
            />
          </Field>
        )}
        <Button
          variant="unstyled"
          size="unstyled"
          disabled={busy}
          className="w-full rounded-full bg-accent py-3.5 font-extrabold text-accent-foreground disabled:opacity-50"
        >
          {busy ? "در حال ثبت…" : "ثبت درخواست"}
        </Button>
      </form>
    </div>
  );
}
