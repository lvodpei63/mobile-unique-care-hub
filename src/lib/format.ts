export function toman(n: number | null | undefined): string {
  if (n == null) return "—";
  return `${n.toLocaleString("fa-IR")} تومان`;
}

export const orderStatus: Record<string, string> = {
  pending: "در انتظار تأیید",
  confirmed: "تأیید شده",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

export const repairStatus: Record<string, string> = {
  received: "ثبت شده",
  awaiting_device: "در انتظار دریافت گوشی",
  diagnosing: "در حال عیب‌یابی",
  repairing: "در حال تعمیر",
  ready: "آماده تحویل",
  delivered: "تحویل داده شد",
  cancelled: "لغو شده",
};

export const repairSteps = ["received", "diagnosing", "repairing", "ready", "delivered"];

export function isValidIranMobile(v: string): boolean {
  return /^09\d{9}$/.test(normalizeDigits(v).trim());
}

export function normalizeDigits(v: string): string {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
