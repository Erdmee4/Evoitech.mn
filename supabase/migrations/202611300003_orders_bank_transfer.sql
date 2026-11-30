-- EVOITECH: secure manual bank-transfer orders
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(),
 order_no text not null unique,
 customer_name text not null,
 phone text not null,
 address jsonb not null,
 latitude double precision not null,
 longitude double precision not null,
 delivery_zone text not null check(delivery_zone in ('A','B','C')),
 subtotal bigint not null check(subtotal>=0),
 delivery_fee bigint not null check(delivery_fee>=0),
 total bigint not null check(total=subtotal+delivery_fee),
 payment_method text not null default 'bank_transfer' check(payment_method='bank_transfer'),
 payment_status text not null default 'pending' check(payment_status in ('pending','paid','rejected')),
 order_status text not null default 'new' check(order_status in ('new','processing','shipped','delivered','cancelled')),
 receipt_path text,
 stock_deducted boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null,
 product_name text not null,
 unit_price bigint not null,
 quantity integer not null check(quantity>0),
 line_total bigint not null,
 original_unit_price bigint not null,
 sale_percent integer not null default 0 check(sale_percent between 0 and 90)
);
alter table public.order_items add column if not exists original_unit_price bigint;
alter table public.order_items add column if not exists sale_percent integer not null default 0 check(sale_percent between 0 and 90);
update public.order_items set original_unit_price=unit_price where original_unit_price is null;
alter table public.order_items alter column original_unit_price set not null;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders" on public.orders for select using (public.is_admin());
drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items" on public.order_items for select using (public.is_admin());
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update using (public.is_admin()) with check (public.is_admin());
revoke all on public.orders, public.order_items from anon, authenticated;
grant select,update on public.orders, public.order_items to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('transfer-receipts','transfer-receipts',false,5242880,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'];
create or replace function public.create_store_order(p_customer_name text,p_phone text,p_address jsonb,p_lat double precision,p_lng double precision,p_delivery_zone text,p_items jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_order public.orders; v_subtotal bigint:=0; v_fee bigint; v_item jsonb; v_product public.products; v_qty integer; v_discounted bigint;
begin
 if p_delivery_zone not in ('A','B','C') then raise exception 'Хүргэлтийн бүс буруу байна.'; end if;
 if p_lat not between 47.7 and 48.2 or p_lng not between 106.5 and 107.3 then raise exception 'Байршил Улаанбаатар хотын хүрээнд байх ёстой.'; end if;
 -- Duplicate product lines are rejected so stock validation cannot be bypassed.
 if exists(select 1 from (select value->>'product_id' as pid,count(*) as n from jsonb_array_elements(p_items) group by value->>'product_id' having count(*)>1) d) then raise exception 'Нэг барааг давхар мөрөөр илгээж болохгүй.'; end if;
 for v_item in select * from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for update;
  if not found then raise exception 'Бүтээгдэхүүн олдсонгүй эсвэл идэвхгүй байна.'; end if;
  if v_qty<1 or v_qty>20 or v_product.stock<v_qty then raise exception 'Үлдэгдэл хүрэлцэхгүй: %',v_product.name; end if;
  v_discounted:=round(v_product.price::numeric*(100-coalesce(v_product.sale_percent,0))/100)::bigint;
  v_subtotal:=v_subtotal+(v_discounted*v_qty);
 end loop;
 v_fee:=case when p_delivery_zone='A' then 0 else 10000 end;
 insert into public.orders(order_no,customer_name,phone,address,latitude,longitude,delivery_zone,subtotal,delivery_fee,total)
 values('EV-'||to_char(now(),'YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),left(trim(p_customer_name),120),left(trim(p_phone),40),p_address,p_lat,p_lng,p_delivery_zone,v_subtotal,v_fee,v_subtotal+v_fee) returning * into v_order;
 for v_item in select * from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid;
  v_discounted:=round(v_product.price::numeric*(100-coalesce(v_product.sale_percent,0))/100)::bigint;
  insert into public.order_items(order_id,product_id,product_name,unit_price,quantity,line_total,original_unit_price,sale_percent)
  values(v_order.id,v_product.id,v_product.name,v_discounted,v_qty,v_discounted*v_qty,v_product.price,coalesce(v_product.sale_percent,0));
 end loop;
 return jsonb_build_object('id',v_order.id,'order_no',v_order.order_no,'subtotal',v_order.subtotal,'delivery_fee',v_order.delivery_fee,'total',v_order.total,'payment_status',v_order.payment_status);
end $$;
revoke all on function public.create_store_order(text,text,jsonb,double precision,double precision,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(text,text,jsonb,double precision,double precision,text,jsonb) to service_role;
create or replace function public.set_order_payment_status(p_order_id uuid,p_status text)
returns void language plpgsql security definer set search_path=public as $$
declare v_order public.orders;
begin
 if p_status not in ('paid','rejected') then raise exception 'Төлөв буруу байна.'; end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Захиалга олдсонгүй.'; end if;
 if v_order.payment_status=p_status then return; end if;
 if v_order.payment_status<>'pending' then raise exception 'Төлбөрийн төлөв аль хэдийн эцэслэгдсэн байна.'; end if;
 if p_status='paid' and v_order.payment_status<>'paid' then
  if not v_order.stock_deducted then
   if exists(select 1 from public.order_items oi join public.products p on p.id=oi.product_id where oi.order_id=p_order_id and p.stock<oi.quantity) then raise exception 'Үлдэгдэл хүрэлцэхгүй тул төлбөрийг баталгаажуулах боломжгүй.'; end if;
   update public.products p set stock=p.stock-oi.quantity from public.order_items oi where oi.order_id=p_order_id and oi.product_id=p.id;
   update public.orders set stock_deducted=true where id=p_order_id;
  end if;
 end if;
 update public.orders set payment_status=p_status,updated_at=now() where id=p_order_id;
end $$;
revoke all on function public.set_order_payment_status(uuid,text) from public,anon,authenticated;
grant execute on function public.set_order_payment_status(uuid,text) to service_role;

update public.store_settings set value='false'::jsonb where key='qpay_enabled';
insert into public.store_settings(key,value) values('qpay_enabled','false'::jsonb),('apple_pay_enabled','false'::jsonb) on conflict(key) do update set value=excluded.value;
