-- EVOITECH: ensure the fixed-fee delivery zone is accepted by the live orders table
-- Earlier migrations may have been applied out of order or the old constraint may remain.
alter table public.orders drop constraint if exists orders_delivery_zone_check;
alter table public.orders
  add constraint orders_delivery_zone_check
  check (delivery_zone in ('A','B','C','STANDARD'));

-- Keep every new order on the fixed 10,000 MNT delivery fee path.
