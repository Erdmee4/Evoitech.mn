-- EVOITECH: store customer email and six-digit numeric transfer references
alter table public.orders add column if not exists customer_email text;

drop function if exists public.create_store_order(text,text,jsonb,double precision,double precision,text,jsonb);
drop function if exists public.create_store_order(text,text,text,jsonb,double precision,double precision,text,jsonb);

create function public.create_store_order(
 p_customer_name text, p_phone text, p_customer_email text, p_address jsonb,
 p_lat double precision, p_lng double precision, p_delivery_zone text, p_items jsonb
) returns jsonb language plpgsql security definer set search_path=public as $$
declare
 v_order public.orders; v_subtotal bigint:=0; v_fee bigint:=10000; v_item jsonb;
 v_product public.products; v_qty integer; v_discounted bigint; v_reference text; v_attempt integer:=0;
begin
 if p_lat not between 47.7 and 48.2 or p_lng not between 106.5 and 107.3 then raise exception 'Байршил Улаанбаатар хотын хүрээнд байх ёстой.'; end if;
 if exists(select 1 from (select value->>'product_id' as pid,count(*) as n from jsonb_array_elements(p_items) group by value->>'product_id' having count(*)>1) d) then raise exception 'Нэг барааг давхар мөрөөр илгээж болохгүй.'; end if;
 for v_item in select * from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for update;
  if not found then raise exception 'Бүтээгдэхүүн олдсонгүй эсвэл идэвхгүй байна.'; end if;
  if v_qty<1 or v_qty>20 or v_product.stock<v_qty then raise exception 'Үлдэгдэл хүрэлцэхгүй: %',v_product.name; end if;
  v_discounted:=round(v_product.price::numeric*(100-coalesce(v_product.sale_percent,0))/100)::bigint;
  v_subtotal:=v_subtotal+(v_discounted*v_qty);
 end loop;
 loop
  v_attempt:=v_attempt+1;
  if v_attempt>20 then raise exception 'Төлбөрийн код үүсгэхэд алдаа гарлаа. Дахин оролдоно уу.'; end if;
  v_reference:=floor(random()*900000+100000)::integer::text;
  begin
   insert into public.orders(order_no,transfer_reference,customer_name,customer_email,phone,address,latitude,longitude,delivery_zone,subtotal,delivery_fee,total)
   values('EV-'||to_char(now(),'YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),v_reference,left(trim(p_customer_name),120),left(trim(p_customer_email),254),left(trim(p_phone),40),p_address,p_lat,p_lng,'STANDARD',v_subtotal,v_fee,v_subtotal+v_fee returning * into v_order;
   exit;
  exception when unique_violation then
   if v_attempt>=20 then raise; end if;
  end;
 end loop;
 for v_item in select * from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer; select * into v_product from public.products where id=(v_item->>'product_id')::uuid;
  v_discounted:=round(v_product.price::numeric*(100-coalesce(v_product.sale_percent,0))/100)::bigint;
  insert into public.order_items(order_id,product_id,product_name,unit_price,quantity,line_total,original_unit_price,sale_percent)
  values(v_order.id,v_product.id,v_product.name,v_discounted,v_qty,v_discounted*v_qty,v_product.price,coalesce(v_product.sale_percent,0));
 end loop;
 return jsonb_build_object('id',v_order.id,'order_no',v_order.order_no,'transfer_reference',v_order.transfer_reference,'subtotal',v_order.subtotal,'delivery_fee',v_order.delivery_fee,'total',v_order.total,'payment_status',v_order.payment_status);
end $$;
revoke all on function public.create_store_order(text,text,text,jsonb,double precision,double precision,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(text,text,text,jsonb,double precision,double precision,text,jsonb) to service_role;
