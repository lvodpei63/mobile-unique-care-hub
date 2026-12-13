
CREATE TABLE public.staff_permissions (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission text NOT NULL CHECK (permission IN ('products','prices','orders','repairs','customers','reports')),
  granted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, permission)
);
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _perm text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select _user_id is not null and (
    exists (select 1 from public.user_roles where user_id=_user_id and role='admin')
    or exists (select 1 from public.staff_permissions where user_id=_user_id and permission=_perm))
$$;
REVOKE EXECUTE ON FUNCTION public.has_permission(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text) TO authenticated, service_role;

CREATE POLICY "own or owner read permissions" ON public.staff_permissions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
GRANT SELECT ON public.staff_permissions TO authenticated;

CREATE OR REPLACE FUNCTION public.my_access()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select jsonb_build_object(
    'owner', exists (select 1 from public.user_roles where user_id=auth.uid() and role='admin'),
    'permissions', coalesce((select jsonb_agg(permission) from public.staff_permissions where user_id=auth.uid()), '[]'::jsonb))
$$;
REVOKE EXECUTE ON FUNCTION public.my_access() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_access() TO authenticated;

CREATE OR REPLACE FUNCTION public.list_staff()
RETURNS TABLE(user_id uuid, email text, permissions text[]) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'forbidden'; end if;
  return query select u.id, u.email::text, array_agg(sp.permission order by sp.permission)
    from public.staff_permissions sp join auth.users u on u.id=sp.user_id group by u.id, u.email order by u.email;
end $$;
REVOKE EXECUTE ON FUNCTION public.list_staff() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.list_staff() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_staff_permissions(_email text, _permissions text[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare target uuid;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'forbidden'; end if;
  select id into target from auth.users where lower(email)=lower(trim(_email)) and email_confirmed_at is not null;
  if target is null then raise exception 'staff_account_not_found'; end if;
  if exists (select 1 from public.user_roles where user_id=target and role='admin') then raise exception 'cannot_change_owner'; end if;
  if exists (select 1 from unnest(coalesce(_permissions,'{}')) p where p not in ('products','prices','orders','repairs','customers','reports')) then raise exception 'invalid_permission'; end if;
  delete from public.staff_permissions where user_id=target and permission <> all(coalesce(_permissions,'{}'));
  insert into public.staff_permissions(user_id, permission, granted_by)
    select target, p, auth.uid() from unnest(coalesce(_permissions,'{}')) p on conflict do nothing;
  return target;
end $$;
REVOKE EXECUTE ON FUNCTION public.set_staff_permissions(text, text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_staff_permissions(text, text[]) TO authenticated;

ALTER TABLE public.products ADD COLUMN condition text NOT NULL DEFAULT 'new' CHECK (condition IN ('new','used'));
ALTER TABLE public.products ADD COLUMN featured boolean NOT NULL DEFAULT false;
CREATE TABLE public.product_costs (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  purchase_price bigint NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.product_costs ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_costs TO authenticated;
CREATE POLICY "cost read" ON public.product_costs FOR SELECT TO authenticated
  USING ((select public.has_permission((select auth.uid()),'prices')) OR (select public.has_permission((select auth.uid()),'reports')));
CREATE POLICY "cost insert" ON public.product_costs FOR INSERT TO authenticated WITH CHECK ((select public.has_permission((select auth.uid()),'prices')));
CREATE POLICY "cost update" ON public.product_costs FOR UPDATE TO authenticated USING ((select public.has_permission((select auth.uid()),'prices'))) WITH CHECK ((select public.has_permission((select auth.uid()),'prices')));
CREATE POLICY "cost delete" ON public.product_costs FOR DELETE TO authenticated USING ((select public.has_permission((select auth.uid()),'prices')));

DROP POLICY "admin write products" ON public.products;
DROP POLICY "admin read products" ON public.products;
CREATE POLICY "staff read products" ON public.products FOR SELECT TO authenticated
  USING (active OR (select public.has_permission((select auth.uid()),'products')));
DROP POLICY "read active products" ON public.products;
CREATE POLICY "public read active products" ON public.products FOR SELECT TO anon USING (active);
CREATE POLICY "staff insert products" ON public.products FOR INSERT TO authenticated WITH CHECK ((select public.has_permission((select auth.uid()),'products')));
CREATE POLICY "staff update products" ON public.products FOR UPDATE TO authenticated USING ((select public.has_permission((select auth.uid()),'products'))) WITH CHECK ((select public.has_permission((select auth.uid()),'products')));
CREATE POLICY "staff delete products" ON public.products FOR DELETE TO authenticated USING ((select public.has_permission((select auth.uid()),'products')));

CREATE OR REPLACE FUNCTION public.guard_product_prices()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if auth.uid() is null then return new; end if;
  if (tg_op='INSERT' or new.price is distinct from old.price or new.old_price is distinct from old.old_price)
     and not public.has_permission(auth.uid(),'prices') then
    raise exception 'price_permission_required';
  end if;
  return new;
end $$;
REVOKE EXECUTE ON FUNCTION public.guard_product_prices() FROM public, anon, authenticated;
CREATE TRIGGER products_price_guard BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.guard_product_prices();

ALTER TABLE public.repair_prices ADD COLUMN active boolean NOT NULL DEFAULT true;
DROP POLICY "admin write prices" ON public.repair_prices;
DROP POLICY "read prices" ON public.repair_prices;
CREATE POLICY "public read active prices" ON public.repair_prices FOR SELECT TO anon USING (active);
CREATE POLICY "read prices" ON public.repair_prices FOR SELECT TO authenticated USING (active OR (select public.has_permission((select auth.uid()),'prices')));
CREATE POLICY "price insert" ON public.repair_prices FOR INSERT TO authenticated WITH CHECK ((select public.has_permission((select auth.uid()),'prices')));
CREATE POLICY "price update" ON public.repair_prices FOR UPDATE TO authenticated USING ((select public.has_permission((select auth.uid()),'prices'))) WITH CHECK ((select public.has_permission((select auth.uid()),'prices')));
CREATE POLICY "price delete" ON public.repair_prices FOR DELETE TO authenticated USING ((select public.has_permission((select auth.uid()),'prices')));

ALTER TABLE public.orders ADD COLUMN payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','refunded'));
ALTER TABLE public.orders ADD COLUMN shipping_status text NOT NULL DEFAULT 'pending' CHECK (shipping_status IN ('pending','preparing','shipped','delivered','returned'));
DROP POLICY "admin manage orders" ON public.orders;
CREATE POLICY "staff read orders" ON public.orders FOR SELECT TO authenticated USING ((select public.has_permission((select auth.uid()),'orders')));
CREATE POLICY "staff update orders" ON public.orders FOR UPDATE TO authenticated USING ((select public.has_permission((select auth.uid()),'orders'))) WITH CHECK ((select public.has_permission((select auth.uid()),'orders')));
CREATE POLICY "owner delete orders" ON public.orders FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

ALTER TABLE public.repairs ADD COLUMN technician_note text NOT NULL DEFAULT '';
DROP POLICY "admin manage repairs" ON public.repairs;
CREATE POLICY "staff read repairs" ON public.repairs FOR SELECT TO authenticated USING ((select public.has_permission((select auth.uid()),'repairs')));
CREATE POLICY "staff update repairs" ON public.repairs FOR UPDATE TO authenticated USING ((select public.has_permission((select auth.uid()),'repairs'))) WITH CHECK ((select public.has_permission((select auth.uid()),'repairs')));
CREATE POLICY "owner delete repairs" ON public.repairs FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

CREATE OR REPLACE FUNCTION public.guard_repair_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if auth.uid() is not null and new.estimated_price is distinct from old.estimated_price and not public.has_permission(auth.uid(),'prices') and not public.has_permission(auth.uid(),'repairs') then
    raise exception 'price_permission_required'; end if;
  return new;
end $$;
REVOKE EXECUTE ON FUNCTION public.guard_repair_price() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_customers()
RETURNS TABLE(phone text, name text, orders bigint, repairs bigint, spent bigint, last_activity timestamptz, history jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_permission(auth.uid(),'customers') then raise exception 'forbidden'; end if;
  return query
  with ev as (
    select o.phone, o.customer_name as name, o.created_at, 'order'::text as kind, o.total as amount, o.status, null::text as label from public.orders o
    union all
    select r.phone, r.customer_name, r.created_at, 'repair', coalesce(r.estimated_price,0), r.status, r.brand||' '||r.model||' — '||r.issue from public.repairs r)
  select ev.phone, (array_agg(ev.name order by ev.created_at desc))[1],
    count(*) filter (where kind='order'), count(*) filter (where kind='repair'),
    coalesce(sum(amount) filter (where kind='order' and ev.status<>'cancelled'),0)::bigint,
    max(ev.created_at),
    jsonb_agg(jsonb_build_object('kind',kind,'at',ev.created_at,'amount',amount,'status',ev.status,'label',label) order by ev.created_at desc)
  from ev group by ev.phone order by max(ev.created_at) desc limit 1000;
end $$;
REVOKE EXECUTE ON FUNCTION public.admin_customers() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_customers() TO authenticated;

CREATE TABLE public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  hours text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  order_methods jsonb NOT NULL DEFAULT '["courier","in_store"]'::jsonb,
  shipping_fee bigint NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  free_shipping_over bigint CHECK (free_shipping_over >= 0),
  shipping_note text NOT NULL DEFAULT '',
  banners jsonb NOT NULL DEFAULT '[]'::jsonb,
  promo_text text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.store_settings (id) VALUES (1);
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.store_settings TO anon;
GRANT SELECT, UPDATE ON public.store_settings TO authenticated;
CREATE POLICY "public read settings" ON public.store_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "owner update settings" ON public.store_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));

CREATE TABLE public.activity_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  actor_email text,
  table_name text NOT NULL,
  action text NOT NULL,
  record_id text,
  summary text NOT NULL DEFAULT '',
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON public.activity_log (created_at DESC);
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.activity_log TO authenticated;
CREATE POLICY "owner read activity" ON public.activity_log FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

CREATE OR REPLACE FUNCTION public.log_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare n jsonb; o jsonb; diff jsonb := '{}'::jsonb; k text; rec jsonb;
begin
  if auth.uid() is null and tg_table_name in ('orders','repairs','products') and tg_op <> 'DELETE' then
    return coalesce(new, old);
  end if;
  n := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  o := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  rec := coalesce(n, o);
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(n) loop
      if k not in ('updated_at') and n->k is distinct from o->k then
        diff := diff || jsonb_build_object(k, jsonb_build_object('from', o->k, 'to', n->k));
      end if;
    end loop;
    if diff = '{}'::jsonb then return new; end if;
  end if;
  insert into public.activity_log(actor_id, actor_email, table_name, action, record_id, summary, changes)
  values (auth.uid(), (select email from auth.users where id=auth.uid()), tg_table_name, lower(tg_op),
    coalesce(rec->>'id', rec->>'product_id', rec->>'user_id'),
    coalesce(rec->>'name', rec->>'tracking_code', rec->>'customer_name', rec->>'service', rec->>'permission', ''),
    case when tg_op='UPDATE' then diff else '{}'::jsonb end);
  return coalesce(new, old);
end $$;
REVOKE EXECUTE ON FUNCTION public.log_activity() FROM public, anon, authenticated;
CREATE TRIGGER log_products AFTER INSERT OR UPDATE OR DELETE ON public.products FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER log_product_costs AFTER INSERT OR UPDATE OR DELETE ON public.product_costs FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER log_repair_prices AFTER INSERT OR UPDATE OR DELETE ON public.repair_prices FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER log_orders AFTER INSERT OR UPDATE OR DELETE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER log_repairs AFTER INSERT OR UPDATE OR DELETE ON public.repairs FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER log_staff AFTER INSERT OR UPDATE OR DELETE ON public.staff_permissions FOR EACH ROW EXECUTE FUNCTION public.log_activity();
CREATE TRIGGER log_settings AFTER UPDATE ON public.store_settings FOR EACH ROW EXECUTE FUNCTION public.log_activity();
