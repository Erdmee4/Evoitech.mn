-- EVOITECH product detail and gallery migration
alter table public.products add column if not exists specifications text;

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.product_images enable row level security;
drop policy if exists "Public can view active product images" on public.product_images;
drop policy if exists "Admins manage product images" on public.product_images;
create policy "Public can view product images" on public.product_images
for select using (exists(select 1 from public.products p where p.id=product_id and p.is_active=true));
create policy "Admins manage product images" on public.product_images
for all using (public.is_admin()) with check (public.is_admin());

insert into public.store_settings(key,value) values
 ('qpay_enabled','true'::jsonb),
 ('apple_pay_enabled','false'::jsonb)
on conflict (key) do nothing;
