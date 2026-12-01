-- EVOITECH customer accounts: securely link orders to Supabase Auth users
alter table public.orders
  add column if not exists customer_user_id uuid references auth.users(id) on delete set null;

create index if not exists orders_customer_user_id_created_at_idx
  on public.orders(customer_user_id, created_at desc);

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders"
  on public.orders for select to authenticated
  using (customer_user_id = (select auth.uid()));

drop policy if exists "Customers read own order items" on public.order_items;
create policy "Customers read own order items"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.customer_user_id = (select auth.uid())
    )
  );

grant select on public.orders, public.order_items to authenticated;

-- Allow the trusted backend service role to attach an authenticated customer
-- to an order created by the server-side create_store_order function.
-- Customers still receive SELECT access only through the ownership policies above.
grant select (id), update (customer_user_id) on table public.orders to service_role;
