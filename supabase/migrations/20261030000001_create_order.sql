-- Crea un pedido completo en una sola transacción. Lo llama solo el servidor (service role)
-- después de validar, cotizar y aplicar rate limit; los montos ya vienen calculados por quoteOrder.

create or replace function public.create_order(p jsonb)
returns table (order_id uuid, order_number bigint, public_token text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  item jsonb;
  opt jsonb;
  promo jsonb;
  v_item_id uuid;
  v_sort int := 0;
begin
  insert into public.orders (
    mode, table_id, customer_name, phone, address, neighborhood, address_reference, zone_id,
    pickup_at, notes, subtotal, discount, delivery_fee, total, payment_method, cash_tendered,
    ip_hash
  ) values (
    (p ->> 'mode')::public.order_mode,
    nullif(p ->> 'table_id', '')::uuid,
    nullif(p ->> 'customer_name', ''),
    nullif(p ->> 'phone', ''),
    nullif(p ->> 'address', ''),
    nullif(p ->> 'neighborhood', ''),
    nullif(p ->> 'address_reference', ''),
    nullif(p ->> 'zone_id', '')::uuid,
    nullif(p ->> 'pickup_at', '')::timestamptz,
    nullif(p ->> 'notes', ''),
    (p ->> 'subtotal')::int,
    (p ->> 'discount')::int,
    (p ->> 'delivery_fee')::int,
    (p ->> 'total')::int,
    (p ->> 'payment_method')::public.payment_method,
    nullif(p ->> 'cash_tendered', '')::int,
    nullif(p ->> 'ip_hash', '')
  )
  returning * into o;

  for item in select * from jsonb_array_elements(p -> 'items') loop
    v_sort := v_sort + 1;
    insert into public.order_items (
      order_id, product_id, variant_id, category_id, product_name, variant_name, quantity,
      base_price, unit_price, line_total, sort
    ) values (
      o.id,
      (item ->> 'product_id')::uuid,
      (item ->> 'variant_id')::uuid,
      (item ->> 'category_id')::uuid,
      item ->> 'product_name',
      item ->> 'variant_name',
      (item ->> 'quantity')::int,
      (item ->> 'base_price')::int,
      (item ->> 'unit_price')::int,
      (item ->> 'line_total')::int,
      v_sort
    )
    returning id into v_item_id;

    for opt in select * from jsonb_array_elements(item -> 'options') loop
      insert into public.order_item_options (
        order_item_id, option_id, group_name, option_name, quantity, charge
      ) values (
        v_item_id,
        (opt ->> 'option_id')::uuid,
        opt ->> 'group_name',
        opt ->> 'option_name',
        (opt ->> 'quantity')::int,
        (opt ->> 'charge')::int
      );
    end loop;
  end loop;

  for promo in select * from jsonb_array_elements(coalesce(p -> 'promotions', '[]'::jsonb)) loop
    insert into public.order_promotions (order_id, promotion_id, name, discount)
    values (o.id, (promo ->> 'promotion_id')::uuid, promo ->> 'name', (promo ->> 'discount')::int);
  end loop;

  insert into public.payments (order_id, method, status, amount)
  values (o.id, o.payment_method, 'pending', o.total);

  insert into public.order_events (order_id, to_status) values (o.id, 'received');

  return query select o.id, o.number, o.public_token;
end $$;

revoke all on function public.create_order(jsonb) from public, anon, authenticated;
