GRANT ALL ON public.staff_permissions, public.product_costs, public.store_settings, public.activity_log TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.activity_log_id_seq TO service_role;
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _perm text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM auth.users WHERE id=_user_id AND email_confirmed_at IS NOT NULL) AND (EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role='admin') OR EXISTS(SELECT 1 FROM public.staff_permissions WHERE user_id=_user_id AND permission=_perm))
$$;
CREATE OR REPLACE FUNCTION public.guard_repair_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF auth.uid() IS NOT NULL AND NEW.estimated_price IS DISTINCT FROM OLD.estimated_price AND NOT public.has_permission(auth.uid(),'prices') THEN RAISE EXCEPTION 'price_permission_required'; END IF; RETURN NEW; END $$;
CREATE TRIGGER repairs_price_guard BEFORE UPDATE ON public.repairs FOR EACH ROW EXECUTE FUNCTION public.guard_repair_price();
ALTER TABLE public.orders ADD COLUMN user_id uuid;
ALTER TABLE public.repairs ADD COLUMN user_id uuid;
CREATE INDEX orders_user_created_idx ON public.orders(user_id,created_at DESC);
CREATE INDEX repairs_user_created_idx ON public.repairs(user_id,created_at DESC);
CREATE OR REPLACE FUNCTION public.bind_record_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN NEW.user_id:=auth.uid(); RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.bind_record_owner() FROM public,anon,authenticated;
CREATE TRIGGER order_bind_owner BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.bind_record_owner();
CREATE TRIGGER repair_bind_owner BEFORE INSERT ON public.repairs FOR EACH ROW EXECUTE FUNCTION public.bind_record_owner();
CREATE OR REPLACE FUNCTION public.guard_record_owner() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'ownership_is_immutable'; END IF; RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.guard_record_owner() FROM public,anon,authenticated;
CREATE TRIGGER orders_owner_guard BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.guard_record_owner();
CREATE TRIGGER repairs_owner_guard BEFORE UPDATE ON public.repairs FOR EACH ROW EXECUTE FUNCTION public.guard_record_owner();
CREATE OR REPLACE FUNCTION public.my_records() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
RETURN jsonb_build_object('orders',coalesce((SELECT jsonb_agg(t) FROM (SELECT id,customer_name,items,total,status,payment_status,shipping_status,created_at FROM public.orders WHERE user_id=auth.uid() ORDER BY created_at DESC LIMIT 500)t),'[]'::jsonb),'repairs',coalesce((SELECT jsonb_agg(t) FROM (SELECT tracking_code,brand,model,issue,status,estimated_price,admin_note,created_at FROM public.repairs WHERE user_id=auth.uid() ORDER BY created_at DESC LIMIT 500)t),'[]'::jsonb)); END $$;
REVOKE EXECUTE ON FUNCTION public.my_records() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.my_records() TO authenticated;
CREATE TABLE public.order_costs(order_id uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE, total_cost bigint, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.order_costs TO authenticated;
GRANT ALL ON public.order_costs TO service_role;
ALTER TABLE public.order_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "report read costs" ON public.order_costs FOR SELECT TO authenticated USING ((SELECT public.has_permission((SELECT auth.uid()),'reports')));
CREATE OR REPLACE FUNCTION public.snapshot_order_cost() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c bigint; missing integer;
BEGIN SELECT sum(pc.purchase_price*(i.value->>'qty')::integer),count(*) FILTER(WHERE pc.product_id IS NULL) INTO c,missing FROM jsonb_array_elements(NEW.items)i LEFT JOIN public.product_costs pc ON pc.product_id=(i.value->>'id')::uuid;
INSERT INTO public.order_costs(order_id,total_cost) VALUES(NEW.id,CASE WHEN missing=0 THEN c ELSE NULL END); RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.snapshot_order_cost() FROM public,anon,authenticated;
CREATE TRIGGER order_cost_snapshot AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.snapshot_order_cost();
CREATE OR REPLACE FUNCTION public.management_report(_days integer) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE since_at timestamptz; result jsonb;
BEGIN IF NOT public.has_permission(auth.uid(),'reports') THEN RAISE EXCEPTION 'forbidden'; END IF;
IF _days NOT IN (1,7,30) THEN RAISE EXCEPTION 'invalid_period'; END IF;
since_at:=date_trunc('day',now() AT TIME ZONE 'Asia/Tehran') AT TIME ZONE 'Asia/Tehran' - make_interval(days=>_days-1);
SELECT jsonb_build_object('orders',count(*),'sales',coalesce(sum(o.total) FILTER(WHERE o.status<>'cancelled'),0),'paid',coalesce(sum(o.total) FILTER(WHERE o.payment_status='paid' AND o.status<>'cancelled'),0),'profit',coalesce(sum(o.total-oc.total_cost) FILTER(WHERE o.payment_status='paid' AND o.status<>'cancelled' AND oc.total_cost IS NOT NULL),0),'unknown_cost_orders',count(*) FILTER(WHERE o.payment_status='paid' AND o.status<>'cancelled' AND oc.total_cost IS NULL)) INTO result FROM public.orders o LEFT JOIN public.order_costs oc ON oc.order_id=o.id WHERE o.created_at>=since_at;
RETURN result || jsonb_build_object('repairs',(SELECT count(*) FROM public.repairs WHERE created_at>=since_at),'repair_income',(SELECT coalesce(sum(estimated_price),0) FROM public.repairs WHERE created_at>=since_at AND status='delivered'),'stock',(SELECT coalesce(sum(stock),0) FROM public.products),'out_of_stock',(SELECT count(*) FROM public.products WHERE active AND stock=0),'inventory',coalesce((SELECT jsonb_agg(t) FROM (SELECT name,stock,active FROM public.products ORDER BY stock,name LIMIT 500)t),'[]'::jsonb),'daily',coalesce((SELECT jsonb_agg(t) FROM(SELECT to_char(created_at AT TIME ZONE 'Asia/Tehran','YYYY-MM-DD') AS day,count(*) AS orders,coalesce(sum(total) FILTER(WHERE status<>'cancelled'),0) AS sales FROM public.orders WHERE created_at>=since_at GROUP BY day ORDER BY day)t),'[]'::jsonb)); END $$;
REVOKE EXECUTE ON FUNCTION public.management_report(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.management_report(integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.set_staff_permissions(_email text,_permissions text[]) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE target uuid;
BEGIN IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
SELECT id INTO target FROM auth.users WHERE lower(email)=lower(trim(_email)); IF target IS NULL THEN RAISE EXCEPTION 'staff_account_not_found'; END IF;
IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=target AND role='admin') THEN RAISE EXCEPTION 'cannot_change_owner'; END IF;
IF EXISTS(SELECT 1 FROM unnest(coalesce(_permissions,'{}'))p WHERE p NOT IN('products','prices','orders','repairs','customers','reports')) THEN RAISE EXCEPTION 'invalid_permission'; END IF;
DELETE FROM public.staff_permissions WHERE user_id=target AND permission<>ALL(coalesce(_permissions,'{}'));
INSERT INTO public.staff_permissions(user_id,permission,granted_by) SELECT target,p,auth.uid() FROM unnest(coalesce(_permissions,'{}'))p ON CONFLICT DO NOTHING; RETURN target; END $$;
CREATE OR REPLACE FUNCTION public.my_access() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT jsonb_build_object('owner',EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='admin') AND EXISTS(SELECT 1 FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL),'permissions',coalesce((SELECT jsonb_agg(permission) FROM public.staff_permissions WHERE user_id=auth.uid() AND EXISTS(SELECT 1 FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL)),'[]'::jsonb)) $$;