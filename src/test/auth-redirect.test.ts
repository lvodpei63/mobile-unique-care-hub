import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { emailConfirmationRedirect } from "@/lib/auth-redirect";
import { routeTree } from "@/routeTree.gen";

describe("Email confirmation return address", () => {
  it("always returns to the published project rather than a temporary preview", () => {
    expect(emailConfirmationRedirect).toBe("https://mobile-unique-care-hub.lovable.app/admin");
  });

  it("returns to an existing public sign-in page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(new URL(emailConfirmationRedirect).pathname).at(-1)?.routeId).toBe("/admin");
  });
});