# EVOITECH bank-transfer checkout setup

The bank-transfer order workflow is implemented in this branch. It is not live until the database migration and Vercel environment variable are configured and the pull request is merged.

## 1. Apply the database migration

1. Open the Supabase project SQL Editor.
2. Open `supabase/migrations/202611300003_orders_bank_transfer.sql` in this repository.
3. Copy the full SQL into the SQL Editor and run it once.
4. Confirm that the `orders` and `order_items` tables and private `transfer-receipts` storage bucket exist.

The migration disables QPay and Apple Pay, creates secure order tables, and adds server-only RPC functions. Do not expose the Supabase service-role key in browser code or in `store_settings`.

## 2. Add the Vercel environment variable

In Vercel → Project → Settings → Environment Variables, add:

- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase project's **service_role** secret key.

The API already has the project URL configured. Do not put the service-role key in GitHub, HTML, or the browser publishable key field. Apply it to Production and Preview as needed, then redeploy after merging.

## 3. Enter the receiving bank details

After deployment, sign in at `/admin.html` → Тохиргоо and fill:

- Банк: Хаан Банк
- Данс эзэмшигч
- Дансны дугаар

The checkout API refuses to create orders until all three fields are present.

## 4. Test safely

Use a low-value test product and a test order. Check that:
- The order appears in Admin → Захиалгууд.
- The total is calculated from database prices and the selected delivery zone.
- The customer can upload a receipt.
- Payment stays pending until the owner checks the actual bank credit and presses Төлбөр баталгаажуулах.

A receipt image is not proof of payment. Stock is deducted once when payment is confirmed.

## Notes

- A zone is selected by the customer; the delivery-zone boundaries have not been georeferenced, so the owner must review the location before confirming delivery.
- Receipt uploads are limited to 3 MB to fit the serverless request limit.
- Gmail notifications are not configured yet; they need a verified email sender and a separate API secret.
- The existing Supabase product-gallery migration `202611300001_product_gallery.sql` should also be applied if it has not already been run.
