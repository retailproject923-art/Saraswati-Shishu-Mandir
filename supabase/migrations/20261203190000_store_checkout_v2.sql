-- Store checkout v2: explicit UPI/COD method with server-side validation.
-- Card is intentionally rejected until a PCI-compliant payment gateway is configured.
create or replace function public.place_school_store_order_v2(
 p_student_id uuid,
 p_items jsonb,
 p_payment_reference text default null,
 p_payment_method text default 'upi'
) returns uuid
language plpgsql security definer set search_path=''
as $function$
declare
 v_user uuid := auth.uid(); v_order_id uuid; v_total numeric := 0;
 v_item jsonb; v_product public.store_products%rowtype;
 v_qty integer; v_product_id uuid; v_role text;
begin
 if v_user is null then raise exception 'Parent or student login required'; end if;
 select p.role into v_role from public.profiles p where p.id=v_user and p.is_active=true;
 if v_role not in ('parent','student') then raise exception 'Active parent or student account required'; end if;
 if not exists(select 1 from public.students s where s.id=p_student_id and s.is_active=true and
  ((v_role='parent' and s.parent_user_id=v_user) or (v_role='student' and s.student_user_id=v_user))) then
  raise exception 'Selected child is not linked to this account';
 end if;
 if p_payment_method not in ('upi','cash_on_delivery','card') then raise exception 'Invalid payment method'; end if;
 if p_payment_method='card' then raise exception 'Card gateway is not configured yet'; end if;
 if p_items is null or pg_catalog.jsonb_typeof(p_items)<>'array' or pg_catalog.jsonb_array_length(p_items)=0 then raise exception 'Cart is empty'; end if;
 if exists(select 1 from pg_catalog.jsonb_array_elements(p_items) x(value) where coalesce((x.value->>'quantity')::integer,0)<1) then raise exception 'Invalid quantity'; end if;
 for v_item in
  select pg_catalog.jsonb_build_object('product_id',g.product_id,'quantity',g.total_quantity)
  from (select (x.value->>'product_id')::uuid product_id,sum((x.value->>'quantity')::integer)::integer total_quantity
   from pg_catalog.jsonb_array_elements(p_items) x(value) group by (x.value->>'product_id')::uuid) g
 loop
  v_product_id:=(v_item->>'product_id')::uuid; v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.store_products where id=v_product_id and is_active=true for update;
  if not found then raise exception 'Product unavailable'; end if;
  if v_product.stock_quantity<v_qty then raise exception 'Insufficient stock for %',v_product.product_name; end if;
  v_total:=v_total+v_product.price*v_qty;
 end loop;
 insert into public.store_orders(parent_user_id,student_id,total_amount,payment_status,order_status,payment_reference,payment_method)
 values(v_user,p_student_id,v_total,'pending','placed',nullif(pg_catalog.btrim(p_payment_reference),''),p_payment_method)
 returning id into v_order_id;
 for v_item in select value from pg_catalog.jsonb_array_elements(p_items)
 loop
  v_qty:=(v_item->>'quantity')::integer; v_product_id:=(v_item->>'product_id')::uuid;
  select * into v_product from public.store_products where id=v_product_id and is_active=true for update;
  if not found then raise exception 'Product unavailable'; end if;
  if v_product.stock_quantity<v_qty then raise exception 'Insufficient stock for %',v_product.product_name; end if;
  insert into public.store_order_items(order_id,product_id,product_name,unit_price,quantity,line_total)
  values(v_order_id,v_product.id,v_product.product_name,v_product.price,v_qty,v_product.price*v_qty);
  update public.store_products set stock_quantity=stock_quantity-v_qty where id=v_product.id;
 end loop;
 return v_order_id;
end;
$function$;
revoke all on function public.place_school_store_order_v2(uuid,jsonb,text,text) from public;
grant execute on function public.place_school_store_order_v2(uuid,jsonb,text,text) to authenticated;
