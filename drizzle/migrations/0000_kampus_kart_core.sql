
create type public.app_role as enum ('operator');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

insert into public.user_roles (user_id, role) values ('61dd4caa-4613-45d2-ac5a-670b085ca7f5', 'operator');

-- universities
create table public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  campus text not null default '',
  city text not null default '',
  status text not null default 'pending' check (status in ('live','waitlist','pending','rejected')),
  requested_by uuid,
  created_at timestamptz not null default now()
);
create unique index universities_name_campus_idx on public.universities (lower(name), lower(campus));
create index universities_requested_by_idx on public.universities (requested_by);
grant select on public.universities to anon;
grant select, insert, update, delete on public.universities to authenticated;
grant all on public.universities to service_role;
alter table public.universities enable row level security;
create policy "Public sees live and waitlist universities" on public.universities for select to anon
  using (status in ('live','waitlist'));
create policy "Signed-in read universities" on public.universities for select to authenticated
  using (status in ('live','waitlist') or requested_by = (select auth.uid()) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Request or operator adds university" on public.universities for insert to authenticated
  with check ((requested_by = (select auth.uid()) and status = 'pending') or (select public.has_role((select auth.uid()), 'operator')));
create policy "Operator updates universities" on public.universities for update to authenticated
  using ((select public.has_role((select auth.uid()), 'operator'))) with check ((select public.has_role((select auth.uid()), 'operator')));
create policy "Operator deletes universities" on public.universities for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'operator')));

create table public.university_waitlist (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, university_id)
);
create index university_waitlist_university_idx on public.university_waitlist (university_id);
grant select, insert, delete on public.university_waitlist to authenticated;
grant all on public.university_waitlist to service_role;
alter table public.university_waitlist enable row level security;
create policy "Read own waitlist or operator" on public.university_waitlist for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Join waitlist as self" on public.university_waitlist for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Leave own waitlist" on public.university_waitlist for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.university_demand()
returns table (university_id uuid, waiting bigint)
language sql stable security invoker set search_path = public
as $$ select university_id, count(*) from public.university_waitlist group by university_id $$;
revoke execute on function public.university_demand() from public, anon;
grant execute on function public.university_demand() to authenticated, service_role;

create table public.pickup_points (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  name text not null,
  details text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index pickup_points_university_idx on public.pickup_points (university_id);
grant select on public.pickup_points to anon;
grant select, insert, update, delete on public.pickup_points to authenticated;
grant all on public.pickup_points to service_role;
alter table public.pickup_points enable row level security;
create policy "Public reads pickup points" on public.pickup_points for select to anon using (true);
create policy "Signed-in reads pickup points" on public.pickup_points for select to authenticated using (true);
create policy "Operator adds pickup points" on public.pickup_points for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'operator')));
create policy "Operator updates pickup points" on public.pickup_points for update to authenticated
  using ((select public.has_role((select auth.uid()), 'operator'))) with check ((select public.has_role((select auth.uid()), 'operator')));
create policy "Operator deletes pickup points" on public.pickup_points for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'operator')));

-- profiles
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  display_name text,
  phone text,
  university_id uuid references public.universities(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_university_idx on public.profiles (university_id);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Read own profile or operator" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Insert own profile" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- shops
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique,
  name text not null,
  description text not null default '',
  university_id uuid not null references public.universities(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  review_note text,
  student_verified boolean not null default false,
  created_at timestamptz not null default now()
);
create index shops_university_idx on public.shops (university_id);
grant select on public.shops to anon;
grant select, insert, update on public.shops to authenticated;
grant all on public.shops to service_role;
alter table public.shops enable row level security;
create policy "Public sees approved shops" on public.shops for select to anon using (status = 'approved');
create policy "Signed-in read shops" on public.shops for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Apply as seller" on public.shops for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending' and student_verified = false);
create policy "Operator updates shops" on public.shops for update to authenticated
  using ((select public.has_role((select auth.uid()), 'operator'))) with check ((select public.has_role((select auth.uid()), 'operator')));

create table public.shop_private (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  phone text not null default '',
  identity_ref text not null default '',
  payout_bank text not null default '',
  payout_account_name text not null default '',
  payout_account_number text not null default '',
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.shop_private to authenticated;
grant all on public.shop_private to service_role;
alter table public.shop_private enable row level security;
create policy "Seller or operator reads seller details" on public.shop_private for select to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Seller adds own details" on public.shop_private for insert to authenticated
  with check (shop_id in (select id from public.shops where owner_id = (select auth.uid())));
create policy "Seller updates own details" on public.shop_private for update to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid())))
  with check (shop_id in (select id from public.shops where owner_id = (select auth.uid())));

-- student verification
create table public.student_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text not null default '',
  university_id uuid not null references public.universities(id),
  school_email text not null default '',
  matric_number text not null,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index student_verifications_university_idx on public.student_verifications (university_id);
create index student_verifications_status_idx on public.student_verifications (status);
grant select, insert, update on public.student_verifications to authenticated;
grant all on public.student_verifications to service_role;
alter table public.student_verifications enable row level security;
create policy "Read own verification or operator" on public.student_verifications for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Submit own verification" on public.student_verifications for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and review_note is null and reviewed_at is null);
create policy "Resubmit own or operator reviews" on public.student_verifications for update to authenticated
  using ((user_id = (select auth.uid()) and status in ('pending','rejected')) or (select public.has_role((select auth.uid()), 'operator')))
  with check ((user_id = (select auth.uid()) and status = 'pending' and review_note is null and reviewed_at is null) or (select public.has_role((select auth.uid()), 'operator')));

create or replace function public.sync_shop_student_verified()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_table_name = 'student_verifications' then
    update public.shops set student_verified = (new.status = 'verified') where owner_id = new.user_id;
  else
    new.student_verified := exists (select 1 from public.student_verifications v where v.user_id = new.owner_id and v.status = 'verified');
  end if;
  return new;
end $$;
revoke execute on function public.sync_shop_student_verified() from public, anon, authenticated;
create trigger student_verifications_sync_shop after insert or update on public.student_verifications
  for each row execute function public.sync_shop_student_verified();
create trigger shops_set_student_verified before insert on public.shops
  for each row execute function public.sync_shop_student_verified();

-- products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id) on delete cascade,
  university_id uuid references public.universities(id),
  name text not null,
  description text not null default '',
  category text not null check (category in ('groceries','cooked-meals','fresh-produce','personal-care','frozen-foods','snacks-drinks','household')),
  price integer not null check (price > 0),
  unit_note text not null default '',
  image_url text,
  badge text,
  preview_vendor text,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  is_preview boolean not null default false,
  created_at timestamptz not null default now()
);
create index products_shop_idx on public.products (shop_id);
create index products_university_idx on public.products (university_id, created_at desc);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Public sees active products" on public.products for select to anon
  using (is_active and (is_preview or shop_id in (select id from public.shops where status = 'approved')));
create policy "Signed-in read products" on public.products for select to authenticated
  using ((is_active and (is_preview or shop_id in (select id from public.shops where status = 'approved')))
    or shop_id in (select id from public.shops where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'operator')));
create policy "Approved seller adds products" on public.products for insert to authenticated
  with check ((is_preview = false and shop_id in (select id from public.shops where owner_id = (select auth.uid()) and status = 'approved'))
    or (select public.has_role((select auth.uid()), 'operator')));
create policy "Approved seller updates products" on public.products for update to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid()) and status = 'approved') or (select public.has_role((select auth.uid()), 'operator')))
  with check ((is_preview = false and shop_id in (select id from public.shops where owner_id = (select auth.uid()) and status = 'approved'))
    or (select public.has_role((select auth.uid()), 'operator')));
create policy "Seller deletes own products" on public.products for delete to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'operator')));

create or replace function public.decrement_stock(_product uuid, _qty integer)
returns boolean language plpgsql security definer set search_path = public
as $$
declare n integer;
begin
  update public.products set stock = stock - _qty where id = _product and stock >= _qty and _qty > 0;
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke execute on function public.decrement_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.decrement_stock(uuid, integer) to service_role;

create or replace function public.restore_stock(_product uuid, _qty integer)
returns void language sql security definer set search_path = public
as $$ update public.products set stock = stock + _qty where id = _product and _qty > 0 $$;
revoke execute on function public.restore_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.restore_stock(uuid, integer) to service_role;

create table public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index saved_items_product_idx on public.saved_items (product_id);
grant select, insert, delete on public.saved_items to authenticated;
grant all on public.saved_items to service_role;
alter table public.saved_items enable row level security;
create policy "Read own saved" on public.saved_items for select to authenticated using (user_id = (select auth.uid()));
create policy "Save as self" on public.saved_items for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Unsave own" on public.saved_items for delete to authenticated using (user_id = (select auth.uid()));

-- settings
create table public.marketplace_settings (
  id integer primary key default 1 check (id = 1),
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  fee_percent numeric(5,2) not null default 10 check (fee_percent >= 0 and fee_percent <= 100),
  delivery_fee integer not null default 0 check (delivery_fee >= 0),
  updated_at timestamptz not null default now()
);
grant select, update on public.marketplace_settings to authenticated;
grant all on public.marketplace_settings to service_role;
alter table public.marketplace_settings enable row level security;
create policy "Signed-in reads settings" on public.marketplace_settings for select to authenticated using (true);
create policy "Operator updates settings" on public.marketplace_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'operator'))) with check ((select public.has_role((select auth.uid()), 'operator')));
insert into public.marketplace_settings (id) values (1);

-- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('KK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  buyer_id uuid not null,
  buyer_name text not null default '',
  phone text not null default '',
  shop_id uuid not null references public.shops(id),
  university_id uuid not null references public.universities(id),
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment','payment_submitted','paid','ready','out_for_delivery','completed','cancelled')),
  fulfilment text not null check (fulfilment in ('pickup','delivery')),
  pickup_point_id uuid references public.pickup_points(id) on delete set null,
  pickup_point_name text,
  delivery_address text,
  subtotal integer not null,
  discount integer not null default 0,
  delivery_fee integer not null default 0,
  total integer not null,
  transfer_reference text,
  payment_note text,
  payment_submitted_at timestamptz,
  payment_verified_at timestamptz,
  ready_at timestamptz,
  completed_at timestamptz,
  cancelled_reason text,
  fee_amount integer,
  payout_amount integer,
  payout_reference text,
  payout_recorded_at timestamptz,
  created_at timestamptz not null default now()
);
create index orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index orders_shop_idx on public.orders (shop_id, created_at desc);
create index orders_status_idx on public.orders (status);
create index orders_university_idx on public.orders (university_id);
create index orders_pickup_point_idx on public.orders (pickup_point_id);
grant select on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Buyer, paid-order seller or operator reads orders" on public.orders for select to authenticated
  using (buyer_id = (select auth.uid())
    or (status in ('paid','ready','out_for_delivery','completed') and shop_id in (select id from public.shops where owner_id = (select auth.uid())))
    or (select public.has_role((select auth.uid()), 'operator')));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  category text not null default '',
  price integer not null,
  quantity integer not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Read items of visible orders" on public.order_items for select to authenticated
  using (order_id in (select id from public.orders));

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  buyer_id uuid not null,
  buyer_name text not null default 'Student',
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);
create index reviews_product_idx on public.reviews (product_id, created_at desc);
create index reviews_shop_idx on public.reviews (shop_id);
create index reviews_buyer_idx on public.reviews (buyer_id);
grant select on public.reviews to anon, authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Anyone reads reviews" on public.reviews for select to anon, authenticated using (true);

create view public.product_ratings with (security_invoker = true) as
  select product_id, round(avg(rating)::numeric, 1) as average, count(*)::integer as review_count
  from public.reviews where product_id is not null group by product_id;
grant select on public.product_ratings to anon, authenticated, service_role;

-- shop for me
create table public.shop_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  contact_name text not null default '',
  phone text not null,
  university_id uuid not null references public.universities(id),
  items text not null,
  brands text not null default '',
  budget integer,
  status text not null default 'new' check (status in ('new','in_progress','done','cancelled')),
  operator_note text,
  created_at timestamptz not null default now()
);
create index shop_requests_user_idx on public.shop_requests (user_id, created_at desc);
create index shop_requests_university_idx on public.shop_requests (university_id);
grant select, insert, update on public.shop_requests to authenticated;
grant all on public.shop_requests to service_role;
alter table public.shop_requests enable row level security;
create policy "Read own requests or operator" on public.shop_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'operator')));
create policy "Send own request" on public.shop_requests for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'new' and operator_note is null);
create policy "Operator updates requests" on public.shop_requests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'operator'))) with check ((select public.has_role((select auth.uid()), 'operator')));

-- seed
insert into public.universities (id, name, campus, city, status) values
  ('10000000-0000-4000-8000-000000000001', 'University of Lagos', 'Akoka Campus', 'Lagos', 'live'),
  ('10000000-0000-4000-8000-000000000002', 'University of Nigeria', 'Enugu Campus', 'Enugu', 'live'),
  ('10000000-0000-4000-8000-000000000003', 'University of Ibadan', 'Main Campus', 'Ibadan', 'live'),
  ('10000000-0000-4000-8000-000000000004', 'University of Nigeria', 'Nsukka Campus', 'Nsukka', 'live');
insert into public.universities (name, campus, city, status) values
  ('Obafemi Awolowo University', 'Main Campus', 'Ile-Ife', 'waitlist'),
  ('Covenant University', 'Main Campus', 'Ota', 'waitlist'),
  ('University of Ilorin', 'Main Campus', 'Ilorin', 'waitlist'),
  ('Ahmadu Bello University', 'Samaru Campus', 'Zaria', 'waitlist'),
  ('University of Benin', 'Ugbowo Campus', 'Benin City', 'waitlist'),
  ('Lagos State University', 'Ojo Campus', 'Lagos', 'waitlist'),
  ('Federal University of Technology Akure', 'Main Campus', 'Akure', 'waitlist'),
  ('University of Port Harcourt', 'Choba Campus', 'Port Harcourt', 'waitlist'),
  ('Bayero University Kano', 'New Campus', 'Kano', 'waitlist'),
  ('Babcock University', 'Main Campus', 'Ilishan-Remo', 'waitlist'),
  ('Federal University of Agriculture Abeokuta', 'Main Campus', 'Abeokuta', 'waitlist'),
  ('University of Abuja', 'Main Campus', 'Abuja', 'waitlist'),
  ('University of Jos', 'Main Campus', 'Jos', 'waitlist'),
  ('University of Calabar', 'Main Campus', 'Calabar', 'waitlist'),
  ('University of Uyo', 'Main Campus', 'Uyo', 'waitlist'),
  ('Ladoke Akintola University of Technology', 'Main Campus', 'Ogbomoso', 'waitlist'),
  ('Olabisi Onabanjo University', 'Main Campus', 'Ago-Iwoye', 'waitlist'),
  ('Delta State University', 'Abraka Campus', 'Abraka', 'waitlist'),
  ('Nnamdi Azikiwe University', 'Awka Campus', 'Awka', 'waitlist'),
  ('Federal University of Technology Owerri', 'Main Campus', 'Owerri', 'waitlist'),
  ('Federal University of Technology Minna', 'Gidan Kwano Campus', 'Minna', 'waitlist'),
  ('Pan-Atlantic University', 'Main Campus', 'Lagos', 'waitlist'),
  ('Landmark University', 'Main Campus', 'Omu-Aran', 'waitlist'),
  ('Afe Babalola University', 'Main Campus', 'Ado-Ekiti', 'waitlist'),
  ('Yaba College of Technology', 'Yaba Campus', 'Lagos', 'waitlist'),
  ('Rivers State University', 'Main Campus', 'Port Harcourt', 'waitlist');
insert into public.pickup_points (university_id, name, details) values
  ('10000000-0000-4000-8000-000000000001', 'Main gate pickup point', 'Collect from the KAMPUS KART rider at the main gate.'),
  ('10000000-0000-4000-8000-000000000002', 'Main gate pickup point', 'Collect from the KAMPUS KART rider at the main gate.'),
  ('10000000-0000-4000-8000-000000000003', 'Main gate pickup point', 'Collect from the KAMPUS KART rider at the main gate.'),
  ('10000000-0000-4000-8000-000000000004', 'Main gate pickup point', 'Collect from the KAMPUS KART rider at the main gate.');
insert into public.products (name, category, price, unit_note, image_url, badge, preview_vendor, is_preview, stock, created_at) values
  ('The hostel staples basket', 'groceries', 12500, 'rice, beans & pantry basics', '/__l5e/assets-v1/ba2b6224-f2d9-46b7-a8d2-ff0b7491b87e/groceries.jpg', 'Student pick', 'Market Run', true, 0, now() - interval '4 minutes'),
  ('Smoky jollof & grilled chicken', 'cooked-meals', 4800, 'single meal', '/__l5e/assets-v1/f741c261-3a3a-44df-8987-f5efed6d1866/jollof.jpg', 'Meal time', 'Pepper Pot Kitchen', true, 0, now() - interval '3 minutes'),
  ('Market-fresh produce bundle', 'fresh-produce', 6500, 'tomatoes, greens & seasonal fruit', '/__l5e/assets-v1/8a1d58ec-eab8-4201-9177-b72b41e6f6b9/produce.jpg', null, 'Green Basket', true, 0, now() - interval '2 minutes'),
  ('Everyday care kit', 'personal-care', 7200, 'daily essentials bundle', '/__l5e/assets-v1/18b6cd1b-902a-4ba5-aadd-4daeb9626d94/care.jpg', 'Essentials', 'Campus Essentials', true, 0, now() - interval '1 minute');
