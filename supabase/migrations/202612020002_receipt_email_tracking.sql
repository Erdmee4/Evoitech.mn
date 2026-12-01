-- Track whether the owner notification for a payment receipt was successfully sent.
alter table public.orders
  add column if not exists receipt_notification_sent_at timestamptz;
