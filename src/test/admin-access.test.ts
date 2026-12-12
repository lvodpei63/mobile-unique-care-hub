import { describe, expect, it } from "vitest";
import { hasVerifiedAdminAccess } from "@/lib/admin-access";

describe("Administration access", () => {
  it("allows the verified owner only after a database admin role is assigned", () => {
    const owner = { email: "moinsaleki79@gmail.com", email_confirmed_at: "2026-12-12T07:34:21Z" };
    expect(hasVerifiedAdminAccess(owner, true)).toBe(true);
    expect(hasVerifiedAdminAccess(owner, false)).toBe(false);
  });
  it("denies ordinary users and future limited staff without an admin role", () => {
    expect(hasVerifiedAdminAccess({ email_confirmed_at: "2026-12-12T07:34:21Z" }, false)).toBe(false);
  });
  it("does not bypass email confirmation for an administrator", () => {
    expect(hasVerifiedAdminAccess({ email_confirmed_at: null }, true)).toBe(false);
  });
  it("denies signed-out visitors", () => {
    expect(hasVerifiedAdminAccess(null, true)).toBe(false);
  });
});