create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.handle_first_admin() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin after insert on auth.users for each row execute function public.handle_first_admin();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null, brand text not null default '', category text not null default 'phone',
  price bigint not null default 0, old_price bigint, image_url text, description text not null default '',
  stock int not null default 0, active boolean not null default true, created_at timestamptz not null default now());
create index products_category_idx on public.products(category);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "read active products" on public.products for select to anon, authenticated using (active);
create policy "admin read products" on public.products for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin write products" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.repair_prices (
  id uuid primary key default gen_random_uuid(), brand text not null, model text not null, service text not null,
  price bigint not null default 0, duration text not null default '', created_at timestamptz not null default now());
create index repair_prices_brand_idx on public.repair_prices(brand);
grant select on public.repair_prices to anon, authenticated;
grant insert, update, delete on public.repair_prices to authenticated;
grant all on public.repair_prices to service_role;
alter table public.repair_prices enable row level security;
create policy "read prices" on public.repair_prices for select to anon, authenticated using (true);
create policy "admin write prices" on public.repair_prices for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.orders (
  id uuid primary key default gen_random_uuid(), customer_name text not null, phone text not null, city text not null default '',
  address text not null default '', items jsonb not null default '[]', total bigint not null default 0,
  status text not null default 'pending', note text not null default '', created_at timestamptz not null default now());
create index orders_created_idx on public.orders(created_at desc);
create index orders_phone_idx on public.orders(phone);
grant insert on public.orders to anon;
grant select, insert, update, delete on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "anyone create order" on public.orders for insert to anon, authenticated with check (status='pending');
create policy "admin manage orders" on public.orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.repairs (
  id uuid primary key default gen_random_uuid(), tracking_code text not null unique,
  customer_name text not null, phone text not null, brand text not null, model text not null, issue text not null,
  delivery_method text not null default 'in_store', address text not null default '',
  status text not null default 'received', estimated_price bigint, admin_note text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index repairs_created_idx on public.repairs(created_at desc);
create index repairs_phone_idx on public.repairs(phone);
grant select, update, delete on public.repairs to authenticated;
grant all on public.repairs to service_role;
alter table public.repairs enable row level security;
create policy "admin manage repairs" on public.repairs for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create or replace function public.create_repair(_name text, _phone text, _brand text, _model text, _issue text, _method text, _address text)
returns text language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if length(trim(_name))=0 or length(trim(_phone))<10 or length(trim(_issue))=0 then raise exception 'invalid'; end if;
  loop
    code := 'MU' || lpad((floor(random()*1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.repairs where tracking_code=code);
  end loop;
  insert into public.repairs(tracking_code, customer_name, phone, brand, model, issue, delivery_method, address)
  values (code, left(_name,100), left(_phone,20), left(_brand,50), left(_model,100), left(_issue,1000), case when _method='courier' then 'courier' else 'in_store' end, left(coalesce(_address,''),500));
  return code;
end $$;
grant execute on function public.create_repair(text,text,text,text,text,text,text) to anon, authenticated;

create or replace function public.track_repair(_code text, _phone text)
returns table(tracking_code text, brand text, model text, issue text, status text, estimated_price bigint, admin_note text, delivery_method text, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.tracking_code, r.brand, r.model, r.issue, r.status, r.estimated_price, r.admin_note, r.delivery_method, r.created_at, r.updated_at
  from public.repairs r where upper(r.tracking_code)=upper(trim(_code)) and r.phone=trim(_phone) $$;
grant execute on function public.track_repair(text,text) to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$ begin new.updated_at = now(); return new; end $$;
create trigger repairs_touch before update on public.repairs for each row execute function public.touch_updated_at();

insert into public.products(name, brand, category, price, old_price, description, stock) values
('Galaxy S24 Ultra 256GB','Samsung','phone',72000000,76000000,'نمایشگر ۶.۸ اینچ، دوربین ۲۰۰ مگاپیکسل، قلم S Pen',5),
('Galaxy A55 128GB','Samsung','phone',21500000,null,'نمایشگر AMOLED، باتری ۵۰۰۰ میلی‌آمپر',12),
('Redmi Note 13 Pro 256GB','Xiaomi','phone',17800000,19000000,'دوربین ۲۰۰ مگاپیکسل، شارژ سریع ۶۷ وات',9),
('iPhone 15 128GB','Apple','phone',68000000,null,'تراشه A16، Dynamic Island',3),
('Poco X6 Pro 512GB','Xiaomi','phone',22900000,null,'پردازنده Dimensity 8300 Ultra',7),
('شارژر سریع ۴۵ وات سامسونگ','Samsung','accessory',1450000,1700000,'شارژر اصلی با کابل Type-C',30),
('هندزفری بلوتوث Redmi Buds 5','Xiaomi','accessory',1890000,null,'نویز کنسلینگ فعال',20),
('گلس فول صفحه','Generic','accessory',150000,null,'محافظ صفحه نمایش سرامیکی',100),
('قاب سیلیکونی','Generic','accessory',350000,null,'قاب ضد ضربه رنگ‌های متنوع',60),
('پاوربانک ۲۰۰۰۰ شیائومی','Xiaomi','accessory',1650000,null,'خروجی ۲۲.۵ وات',15);

insert into public.repair_prices(brand, model, service, price, duration) values
('Samsung','Galaxy S24 Ultra','تعویض صفحه نمایش',18500000,'۲ ساعت'),
('Samsung','Galaxy S24 Ultra','تعویض باتری',3200000,'۱ ساعت'),
('Samsung','Galaxy A55','تعویض صفحه نمایش',5800000,'۱ ساعت'),
('Samsung','Galaxy A55','تعویض سوکت شارژ',950000,'۴۵ دقیقه'),
('Apple','iPhone 13','تعویض صفحه نمایش',9500000,'۱ ساعت'),
('Apple','iPhone 13','تعویض باتری',2900000,'۴۵ دقیقه'),
('Apple','iPhone 15','تعویض صفحه نمایش',16000000,'۲ ساعت'),
('Xiaomi','Redmi Note 13 Pro','تعویض صفحه نمایش',4200000,'۱ ساعت'),
('Xiaomi','Redmi Note 13 Pro','تعویض باتری',1300000,'۴۵ دقیقه'),
('Xiaomi','Poco X6 Pro','تعمیر برد / آب‌خوردگی',2500000,'۲ تا ۳ روز');