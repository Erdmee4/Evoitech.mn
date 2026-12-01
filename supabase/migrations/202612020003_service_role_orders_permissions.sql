-- Allow the trusted server-side API to read orders and update receipt/account-link fields.
grant select, update on table public.orders to service_role;
