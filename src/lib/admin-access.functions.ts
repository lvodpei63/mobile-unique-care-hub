import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hasVerifiedAdminAccess } from "@/lib/admin-access";

export const checkAdminAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    if (authError || !auth.user || auth.user.id !== context.userId) return false;
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) throw new Error("بررسی دسترسی انجام نشد؛ دوباره تلاش کنید");
    return hasVerifiedAdminAccess(auth.user, isAdmin === true);
  });