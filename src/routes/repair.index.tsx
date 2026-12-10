import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { repairPricesQuery } from "@/lib/queries";
import { toman } from "@/lib/format";
import { PageHeader } from "@/components/AppShell";
import { inputCls } from "@/components/Field";

export const Route = createFileRoute("/repair/")({
  head: () => ({
    meta: [
      { title: "استعلام قیمت تعمیرات | Mobile Unique" },
      { name: "description", content: "استعلام آنلاین قیمت تعمیر و تعویض قطعات موبایل" },
      { property: "og:title", content: "استعلام قیمت تعمیرات | Mobile Unique" },
      { property: "og:description", content: "استعلام آنلاین قیمت تعمیر و تعویض قطعات موبایل" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(repairPricesQuery()),
  component: RepairPrices,
});

function RepairPrices() {
  const { data } = useSuspenseQuery(repairPricesQuery());
  const brands = [...new Set(data.map((r) => r.brand))];
  const [brand, setBrand] = useState("");
  const models = [...new Set(data.filter((r) => !brand || r.brand === brand).map((r) => r.model))];
  const [model, setModel] = useState("");
  const rows = data.filter((r) => (!brand || r.brand === brand) && (!model || r.model === model));
  return (
    <div>
      <PageHeader title="استعلام قیمت تعمیرات" subtitle="برند و مدل گوشی را انتخاب کنید" />
      <div className="space-y-3 px-4 pt-4">
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="برند"
            className={inputCls}
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setModel("");
            }}
          >
            <option value="">همه برندها</option>
            {brands.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <select
            aria-label="مدل"
            className={inputCls}
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            <option value="">همه مدل‌ها</option>
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg bg-card p-3.5 shadow-card"
            >
              <div className="min-w-0">
                <p className="font-bold">{r.service}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {r.brand} {r.model} · زمان: {r.duration}
                </p>
              </div>
              <p className="text-sm font-extrabold">{toman(r.price)}</p>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          قیمت‌ها تقریبی است و پس از عیب‌یابی نهایی می‌شود.
        </p>
        <Link
          to="/repair/request"
          className="block w-full rounded-full bg-accent py-3.5 text-center font-extrabold text-accent-foreground"
        >
          ثبت درخواست تعمیر
        </Link>
      </div>
    </div>
  );
}
