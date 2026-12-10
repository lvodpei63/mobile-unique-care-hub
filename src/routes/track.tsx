import { Button } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { normalizeDigits, repairStatus, repairSteps, toman } from "@/lib/format";
import { PageHeader } from "@/components/AppShell";
import { Field, inputCls } from "@/components/Field";

export const Route = createFileRoute("/track")({
  validateSearch: z.object({ code: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "پیگیری تعمیرات | Mobile Unique" },
      { name: "description", content: "پیگیری وضعیت تعمیر گوشی با کد پیگیری" },
      { property: "og:title", content: "پیگیری تعمیرات | Mobile Unique" },
      { property: "og:description", content: "پیگیری وضعیت تعمیر گوشی با کد پیگیری" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Track,
});

type Result = {
  tracking_code: string;
  brand: string;
  model: string;
  issue: string;
  status: string;
  estimated_price: number | null;
  admin_note: string;
};

function Track() {
  const search = Route.useSearch();
  const [code, setCode] = useState(search.code ?? "");
  const [phone, setPhone] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.rpc("track_repair", {
      _code: normalizeDigits(code),
      _phone: normalizeDigits(phone),
    });
    setBusy(false);
    const row = data?.[0];
    if (error || !row) {
      setRes(null);
      toast.error("درخواستی با این مشخصات پیدا نشد");
      return;
    }
    setRes(row);
  }

  const stepIdx = res ? repairSteps.indexOf(res.status) : -1;
  return (
    <div>
      <PageHeader title="پیگیری تعمیرات" subtitle="کد پیگیری و شماره موبایل را وارد کنید" />
      <form onSubmit={submit} className="space-y-3 px-4 pt-4">
        <Field label="کد پیگیری">
          <input
            dir="ltr"
            className={inputCls}
            placeholder="MU123456ABCDEF"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </Field>
        <Field label="شماره موبایل">
          <input
            className={inputCls}
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <Button
          variant="unstyled"
          size="unstyled"
          disabled={busy}
          className="w-full rounded-full bg-primary py-3.5 font-extrabold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "در حال جستجو…" : "پیگیری"}
        </Button>
      </form>
      {res && (
        <div className="mx-4 mt-5 rounded-lg bg-card p-4 shadow-card">
          <div className="flex justify-between text-sm">
            <span className="font-bold">
              {res.brand} {res.model}
            </span>
            <span dir="ltr" className="text-muted-foreground">
              {res.tracking_code}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{res.issue}</p>
          <p className="mt-3 inline-block rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
            {repairStatus[res.status] ?? res.status}
          </p>
          {stepIdx >= 0 && (
            <ol className="mt-4 space-y-3">
              {repairSteps.map((s, i) => (
                <li key={s} className="flex items-center gap-3">
                  <span
                    className={`flex size-7 items-center justify-center rounded-full text-xs ${i <= stepIdx ? "bg-success text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {i <= stepIdx ? <Check className="size-4" /> : (i + 1).toLocaleString("fa-IR")}
                  </span>
                  <span className={i <= stepIdx ? "font-semibold" : "text-muted-foreground"}>
                    {repairStatus[s]}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {res.estimated_price != null && (
            <p className="mt-4 text-sm">
              هزینه تعمیر: <b>{toman(res.estimated_price)}</b>
            </p>
          )}
          {res.admin_note && (
            <p className="mt-2 rounded-lg bg-secondary p-3 text-sm">{res.admin_note}</p>
          )}
        </div>
      )}
    </div>
  );
}
