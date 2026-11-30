alter table public.products
  add column if not exists sale_percent integer not null default 0
  check (sale_percent between 0 and 90);

comment on column public.products.sale_percent is
  'Discount percentage from the regular price; 0 means no active sale.';
