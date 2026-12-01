-- EVOITECH: restore missing order item pricing columns
alter table public.order_items
  add column if not exists original_unit_price bigint;

alter table public.order_items
  add column if not exists sale_percent integer not null default 0
  check (sale_percent between 0 and 90);

update public.order_items
set original_unit_price = unit_price
where original_unit_price is null;

alter table public.order_items
  alter column original_unit_price set not null;
