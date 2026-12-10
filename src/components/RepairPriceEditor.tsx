import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Field, inputCls } from "@/components/Field";
import { normalizeDigits, toman } from "@/lib/format";

type Price = Database["public"]["Tables"]["repair_prices"]["Row"];
export function RepairPriceEditor({ row }: { row: Price }) {
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState(String(row.price));
  const [duration, setDuration] = useState(row.duration);
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin", "repair_prices"] });
    qc.invalidateQueries({ queryKey: ["repair_prices"] });
  };
  async function save() {
    const value = Number(normalizeDigits(price));
    if (!Number.isFinite(value) || value < 0) {
      toast.error("قیمت معتبر وارد کنید");
      return;
    }
    const { error } = await supabase
      .from("repair_prices")
      .update({ price: value, duration })
      .eq("id", row.id);
    if (error) {
      toast.error("ذخیره نشد");
      return;
    }
    setEditing(false);
    refresh();
    toast.success("تعرفه ذخیره شد");
  }
  async function remove() {
    if (!confirm("این تعرفه حذف شود؟")) return;
    const { error } = await supabase.from("repair_prices").delete().eq("id", row.id);
    if (error) toast.error("حذف نشد");
    else refresh();
  }
  return (
    <li className="rounded-lg border bg-card p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {row.service} — {row.brand} {row.model}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {toman(row.price)} · {row.duration}
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="ویرایش تعرفه"
            onClick={() => setEditing(!editing)}
          >
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon" aria-label="حذف تعرفه" onClick={remove}>
            <Trash2 />
          </Button>
        </div>
      </div>
      {editing && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Field label="قیمت تعرفه (تومان)">
            <input
              className={inputCls}
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </Field>
          <Field label="زمان تعمیر">
            <input
              className={inputCls}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </Field>
          <Button className="col-span-2" onClick={save}>
            ذخیره تعرفه
          </Button>
        </div>
      )}
    </li>
  );
}
