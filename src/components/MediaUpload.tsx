import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export function MediaUpload({ value, onChange, folder = "products" }: { value: string; onChange: (url: string) => void; folder?: "products" | "banners" }) {
  const [busy, setBusy] = useState(false);
  return <div className="flex flex-wrap items-center gap-3">
    {value && <img src={value} alt="تصویر انتخاب‌شده" className="size-20 rounded-lg border object-contain" />}
    <Button type="button" variant="outline" disabled={busy} asChild>
      <label className="cursor-pointer"><ImagePlus />{busy ? "در حال بارگذاری…" : "بارگذاری تصویر"}
        <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > 5 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) { toast.error("تصویر JPG، PNG یا WebP تا ۵ مگابایت انتخاب کنید"); return; }
          setBusy(true);
          const suffix = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
          const path = `${folder}/${crypto.randomUUID()}.${suffix}`;
          const { error } = await supabase.storage.from("store-media").upload(path, file, { contentType: file.type, upsert: false });
          setBusy(false);
          if (error) { toast.error("تصویر ذخیره نشد؛ دسترسی و اتصال را بررسی کنید"); return; }
          onChange(supabase.storage.from("store-media").getPublicUrl(path).data.publicUrl);
        }} />
      </label>
    </Button>
  </div>;
}