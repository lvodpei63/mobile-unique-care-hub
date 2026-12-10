import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-lg border bg-card px-4 py-3 text-sm outline-hidden focus:ring-2 focus:ring-ring";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}
