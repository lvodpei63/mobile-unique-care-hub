import { createContext, useContext } from "react";

export const permissionLabels = {
  products: "محصولات", prices: "قیمت‌ها و تعرفه‌ها", orders: "سفارش‌ها",
  repairs: "تعمیرات", customers: "مشتریان", reports: "گزارش‌ها",
} as const;
export type Permission = keyof typeof permissionLabels;
export type PanelAccess = { owner: boolean; permissions: string[] };
export const emptyAccess: PanelAccess = { owner: false, permissions: [] };
export function canAccess(access: PanelAccess, permission: Permission): boolean {
  return access.owner || access.permissions.includes(permission);
}
export function hasPanelAccess(access: PanelAccess): boolean {
  return access.owner || Object.keys(permissionLabels).some((p) => access.permissions.includes(p));
}
export const PanelAccessContext = createContext<PanelAccess>(emptyAccess);
export function usePanelAccess() { return useContext(PanelAccessContext); }