import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { emptyAccess, type PanelAccess } from "@/lib/panel-access";
import { emailConfirmationRedirect } from "@/lib/auth-redirect";

export const getPanelAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).handler(async ({ context }) => {
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    if (authError || !auth.user?.email_confirmed_at || auth.user.id !== context.userId) return emptyAccess;
    const { data, error } = await context.supabase.rpc("my_access");
    if (error) throw new Error("بررسی دسترسی انجام نشد");
    const parsed = z.object({ owner: z.boolean(), permissions: z.array(z.string()) }).parse(data);
    return parsed satisfies PanelAccess;
  });

export const inviteStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: z.email(), permissions: z.array(z.enum(["products","prices","orders","repairs","customers","reports"])) }))
  .handler(async ({ context, data }) => {
    const { data: owner, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: auth } = await context.supabase.auth.getUser();
    if (roleError || !owner || !auth.user?.email_confirmed_at) throw new Error("این کار فقط برای مدیر اصلی مجاز است");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, { redirectTo: emailConfirmationRedirect });
    if (inviteError) throw new Error("دعوت ارسال نشد؛ برای حساب موجود از ذخیره دسترسی استفاده کنید");
    const { error } = await context.supabase.rpc("set_staff_permissions", { _email: data.email, _permissions: data.permissions });
    if (error) throw new Error("دعوت ارسال شد اما مجوزها ذخیره نشد؛ دوباره ذخیره دسترسی را بزنید");
    return { ok: true };
  });