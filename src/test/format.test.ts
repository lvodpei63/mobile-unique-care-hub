import { describe, expect, it } from "vitest";
import { isValidIranMobile, normalizeDigits } from "@/lib/format";

describe("mobile validation", () => {
  it("accepts Persian digits", () => expect(isValidIranMobile("۰۹۱۲۱۲۳۴۵۶۷")).toBe(true));
  it("rejects short numbers", () => expect(isValidIranMobile("0912123")).toBe(false));
  it("normalizes digits", () => expect(normalizeDigits("۱۲۳")).toBe("123"));
});
