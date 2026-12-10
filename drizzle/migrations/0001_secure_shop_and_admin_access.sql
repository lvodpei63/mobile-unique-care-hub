create or replace function public.handle_first_admin() returns trigger language plpgsql security definer set search_path = public as $$ begin return new; end $$;
revoke execute on function public.handle_first_admin() from public, anon, authenticated;
revoke insert on public.orders from anon, authenticated;
create or replace function public.create_order(_name text, _phone text, _city text, _address text, _note text, _items jsonb)
returns uuid language plpgsql security definer set search_path=public as $$
declare item jsonb; p public.products%rowtype; qty integer; total_price bigint:=0; safe_items jsonb:='[]'::jsonb; order_id uuid;
begin
 if length(trim(_name)) not between 2 and 100 or _phone !~ '^09[0-9]{9}$' or length(trim(_address)) not between 5 and 500 or length(_city)>100 or length(_note)>1000 then raise exception 'invalid_order'; end if;
 if jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) not between 1 and 50 then raise exception 'invalid_items'; end if;
 for item in select value from jsonb_array_elements(_items) order by value->>'id' loop
  qty:=(item->>'qty')::integer;
  if qty is null or qty not between 1 and 20 then raise exception 'invalid_quantity'; end if;
  select * into p from public.products where id=(item->>'id')::uuid and active for update;
  if not found or p.stock<qty then raise exception 'out_of_stock'; end if;
  total_price:=total_price+p.price*qty;
  safe_items:=safe_items || jsonb_build_array(jsonb_build_object('id',p.id,'name',p.name,'price',p.price,'qty',qty));
  update public.products set stock=stock-qty where id=p.id;
 end loop;
 insert into public.orders(customer_name,phone,city,address,note,items,total) values(trim(_name),_phone,trim(_city),trim(_address),trim(_note),safe_items,total_price) returning id into order_id;
 return order_id;
end $$;
revoke execute on function public.create_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.create_order(text,text,text,text,text,jsonb) to anon,authenticated;
create or replace function public.create_repair(_name text,_phone text,_brand text,_model text,_issue text,_method text,_address text)
returns text language plpgsql security definer set search_path=public as $$
declare code text;
begin
 if length(trim(_name)) not between 2 and 100 or _phone !~ '^09[0-9]{9}$' or length(trim(_brand)) not between 1 and 50 or length(trim(_model)) not between 1 and 100 or length(trim(_issue)) not between 2 and 1000 or _method not in ('courier','in_store') or length(_address)>500 or (_method='courier' and length(trim(_address))<5) then raise exception 'invalid_repair'; end if;
 code:='MU' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12));
 insert into public.repairs(tracking_code,customer_name,phone,brand,model,issue,delivery_method,address)
 values(code,trim(_name),_phone,_brand,trim(_model),trim(_issue),_method,trim(_address));
 return code;
end $$;
revoke execute on function public.create_repair(text,text,text,text,text,text,text) from public;
grant execute on function public.create_repair(text,text,text,text,text,text,text) to anon,authenticated;
revoke execute on function public.track_repair(text,text) from public;
grant execute on function public.track_repair(text,text) to anon,authenticated;
alter table public.products add constraint products_price_nonnegative check(price>=0), add constraint products_stock_nonnegative check(stock>=0);
alter table public.repair_prices add constraint repair_price_nonnegative check(price>=0);