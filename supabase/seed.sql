-- Seed: carta real de Alien Ice Cocktails (assets/Carta Alien Cockatils (PDF).pdf).
-- Los datos marcados "EJEMPLO" no salen de la carta y se ajustan desde el panel.
-- Idempotente: borra el catálogo y la operación antes de insertar (no toca pedidos).

begin;

delete from public.promotions;
delete from public.products;
delete from public.categories;
delete from public.business_hours;
delete from public.delivery_zones;
delete from public.settings;
insert into public.dining_tables (number, label)
select n, 'Mesa ' || n from generate_series(1, 15) as n          -- EJEMPLO: 15 mesas
on conflict (number) do nothing;

insert into public.settings (whatsapp, instagram, address, transfer_accounts, prep_minutes)
values (
  '573005728022',
  'alien.cocktails',
  'Dg. 56 #42-188, Ciudad Niquía, Bello, Antioquia',
  '[{"provider":"Nequi","number":"3005728022","holder":"Alien Ice Cocktails"},
    {"provider":"Daviplata","number":"3005728022","holder":"Alien Ice Cocktails"}]', -- EJEMPLO
  15
);

-- EJEMPLO: lun–jue y dom 4 p. m.–12 a. m. · vie–sáb 4 p. m.–3 a. m.
insert into public.business_hours (weekday, opens, closes) values
  (0, '16:00', '00:00'), (1, '16:00', '00:00'), (2, '16:00', '00:00'),
  (3, '16:00', '00:00'), (4, '16:00', '00:00'),
  (5, '16:00', '03:00'), (6, '16:00', '03:00');

-- EJEMPLO: zonas y costos de domicilio
insert into public.delivery_zones (name, neighborhoods, fee, min_order, eta_minutes, sort) values
  ('Niquía',            '{Niquía,Barrio Obrero,Ciudad Niquía,Panamericano}', 4000, 15000, 30, 1),
  ('Bello Centro',      '{Centro,El Rosario,Prado,Suárez}',                  5000, 20000, 40, 2),
  ('Cabañas',           '{Cabañas,Cabañitas,Los Alpes}',                     6000, 20000, 40, 3),
  ('Hermosa Provincia', '{Hermosa Provincia,Altos de Niquía,Ciudadela del Norte}', 6000, 20000, 45, 4),
  ('Copacabana',        '{Copacabana centro,Machado}',                       8000, 30000, 50, 5);

do $$
declare
  c_granizados uuid; c_peceras uuid; c_cremosos uuid; c_shots uuid; c_chelas uuid;
  c_cocteles uuid; c_bebidas uuid; c_mekato uuid; c_botellas uuid; c_narguile uuid;
  p uuid; g uuid; v8 uuid; v12 uuid; v16 uuid;
  flavor record; topping record;
begin
  insert into public.categories (slug, name, description, sort) values
    ('granizados', 'Granizados Galácticos', 'Ármalos a tu gusto: sabor, tamaño y 3 toppings gratis.', 1)
    returning id into c_granizados;
  insert into public.categories (slug, name, description, sort) values
    ('peceras', 'Peceras', 'Para compartir (o no).', 2) returning id into c_peceras;
  insert into public.categories (slug, name, sort) values
    ('cremosos', 'Cremosos', 3) returning id into c_cremosos;
  insert into public.categories (slug, name, description, sort) values
    ('shots', 'Shots', '1 a $7.000 · 3 a $15.000', 4) returning id into c_shots;
  insert into public.categories (slug, name, description, sort) values
    ('chelas-y-sodas', 'Chelas & Sodas', 'Traen sal, fruta y bolas explosivas de tu preferencia.', 5)
    returning id into c_chelas;
  insert into public.categories (slug, name, sort) values
    ('cocteles', 'Cócteles', 6) returning id into c_cocteles;
  insert into public.categories (slug, name, sort) values
    ('bebidas', 'Otras bebidas', 7) returning id into c_bebidas;
  insert into public.categories (slug, name, sort) values
    ('mekato', 'Mekato', 8) returning id into c_mekato;
  insert into public.categories (slug, name, sort) values
    ('botellas', 'Botellas', 9) returning id into c_botellas;
  insert into public.categories (slug, name, description, sort) values
    ('narguile', 'Narguile', 'Servicio solo en el local.', 10) returning id into c_narguile;

  -- ── Granizado Galáctico (pieza estrella del configurador) ──
  insert into public.products (category_id, slug, name, description, accent_hex, configurable, featured, sort)
  values (c_granizados, 'granizado-galactico', 'Granizado Galáctico',
          'Elige sabor y tamaño, ponle 3 toppings gratis y súmale jeringas de shot.', '#00E600', true, true, 1)
  returning id into p;
  insert into public.product_variants (product_id, name, size_oz, price, sort) values
    (p, '8 oz', 8, 8000, 1), (p, '12 oz', 12, 12000, 2), (p, '16 oz', 16, 15000, 3);

  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  for flavor in select * from (values
    ('Bombombum de Fresa', 'Whisky',               '#FF2E6E', true,  1),
    ('Nube Rosé',          'Vodka',                '#FF9AD5', true,  2),
    ('Uva',                'Ginebra & vodka',      '#7B2DBE', true,  3),
    ('Mora Azul',          'Vodka',                '#2F5BFF', true,  4),
    ('Frutos Negros',      'Coñac & vodka',        '#4A0E3A', true,  5),
    ('Perla Negra',        'Frutos rojos & Jäger', '#9B0F2E', true,  6),
    ('Maracu-mango',       'Tequila',              '#FF9F1C', true,  7),
    ('Maracuyá',           'Ginebra & tequila',    '#FFD21F', true,  8),
    ('Sabor del mes',      'Sin licor',            '#39FF88', false, 9)
  ) as f(name, note, color, alcohol, sort) loop
    insert into public.options (group_id, name, description, color_hex, contains_alcohol, sort)
    values (g, flavor.name, flavor.note, flavor.color, flavor.alcohol, flavor.sort);
  end loop;

  -- EJEMPLO: toppings tomados de la foto del producto; extra $1.000 desde el 4.º.
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, extra_unit_price, sort)
  values (p, 'Toppings', 0, 6, 3, 1000, 2) returning id into g;
  for topping in select * from (values
    ('Perlas explosivas de fresa',   '#FF2E4D', 1),
    ('Perlas explosivas de manzana', '#7CFF4F', 2),
    ('Perlas explosivas de mango',   '#FFB627', 3),
    ('Gomitas de ositos',            '#FF6B35', 4),
    ('Gomitas ácidas',               '#C6FF3D', 5),
    ('Masmelos',                     '#FFE3F1', 6),
    ('Chicles',                      '#6EC8FF', 7)
  ) as t(name, color, sort) loop
    insert into public.options (group_id, name, color_hex, sort)
    values (g, topping.name, topping.color, topping.sort);
  end loop;

  insert into public.option_groups (product_id, name, min_select, max_select, allow_repeat, sort)
  values (p, 'Jeringas de shot', 0, 5, true, 3) returning id into g;
  insert into public.options (group_id, name, description, price_delta, contains_alcohol, sort)
  values (g, 'Jeringa de shot', 'Para echarle al granizado', 2000, true, 1);

  -- ── Peceras ──
  insert into public.products (category_id, slug, name, description, featured, sort)
  values (c_peceras, 'pecera-personal', 'Pecera personal', '3 toppings de tu elección.', true, 1)
  returning id into p;
  insert into public.product_variants (product_id, name, price, sort) values
    (p, 'Con cerveza nacional', 20000, 1), (p, 'Con cerveza premium', 23000, 2),
    (p, 'Con Smirnoff', 28000, 3), (p, 'Con Like', 22000, 4);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, extra_unit_price, sort)
  values (p, 'Toppings', 0, 6, 3, 1000, 1) returning id into g;
  insert into public.options (group_id, name, color_hex, sort)
  select g, o.name, o.color_hex, o.sort from public.options o
  join public.option_groups og on og.id = o.group_id
  join public.products pr on pr.id = og.product_id
  where pr.slug = 'granizado-galactico' and og.name = 'Toppings';

  insert into public.products (category_id, slug, name, description, sort)
  values (c_peceras, 'pecera-extra-grande', 'Pecera extra grande', 'Elige solo una opción.', 2)
  returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, 'Extra grande', 65000);
  insert into public.option_groups (product_id, name, min_select, max_select, sort)
  values (p, 'Acompañante', 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, contains_alcohol, sort) values
    (g, '1 cerveza nacional', true, 1), (g, '1 Like', true, 2), (g, '5 jeringas', true, 3);

  -- ── Cremoso ──
  insert into public.products (category_id, slug, name, liquor_note, sort)
  values (c_cremosos, 'cremoso-alpinito', 'Cremoso Alpinito con tequila', 'Tequila', 1)
  returning id into p;
  insert into public.product_variants (product_id, name, size_oz, price, sort) values
    (p, '8 oz', 8, 9000, 1), (p, '12 oz', 12, 13000, 2), (p, '16 oz', 16, 16000, 3);

  -- ── Shots ──
  insert into public.products (category_id, slug, name, sort)
  values (c_shots, 'shot', 'Shot', 1) returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, '1 shot', 7000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Shot', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, description, contains_alcohol, sort) values
    (g, 'Derrame Cerebral', 'Granadina de cereza, triple sec, crema de whisky, vodka', true, 1),
    (g, 'Alien', 'Granadina, mango biche, zumo de limón, ron blanco', true, 2),
    (g, 'Meteorito', 'Granadina de curazao, granadina de cereza, vodka', true, 3),
    (g, 'Nubes de Neptuno', 'Granadina de curazao, triple sec, crema de whisky, gin', true, 4),
    (g, 'Fuego de Marte', 'Granadina de cereza, zumo de naranja, tequila', true, 5);

  insert into public.products (category_id, slug, name, description, featured, sort)
  values (c_shots, 'combo-3-shots', 'Combo 3 shots', 'Mezcla los que quieras.', true, 2)
  returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, '3 shots', 15000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, allow_repeat, sort)
  values (p, 'Shots', 3, 3, 3, true, 1) returning id into g;
  insert into public.options (group_id, name, description, contains_alcohol, sort)
  select g, o.name, o.description, true, o.sort from public.options o
  join public.option_groups og on og.id = o.group_id
  join public.products pr on pr.id = og.product_id
  where pr.slug = 'shot';

  -- ── Chelas & Sodas ──
  insert into public.products (category_id, slug, name, contains_alcohol, sort)
  values (c_chelas, 'soda-saborizada', 'Soda saborizada', false, 1) returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, 'Soda', 9000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, color_hex, sort) values
    (g, 'Cereza', '#D7263D', 1), (g, 'Mango biche', '#B5E61D', 2), (g, 'Maracuyá', '#FFD21F', 3);

  insert into public.products (category_id, slug, name, sort)
  values (c_chelas, 'cerveza-saborizada', 'Cerveza saborizada', 2) returning id into p;
  insert into public.product_variants (product_id, name, price, sort) values
    (p, 'Con cerveza nacional', 11000, 1), (p, 'Con cerveza premium', 14000, 2), (p, 'Con Smirnoff', 19000, 3);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, color_hex, sort) values
    (g, 'Cereza', '#D7263D', 1), (g, 'Mango biche', '#B5E61D', 2), (g, 'Maracuyá', '#FFD21F', 3);

  -- ── Cócteles ──
  insert into public.products (category_id, slug, name, description, sort) values
    (c_cocteles, 'margarita-tradicional', 'Margarita tradicional', 'Tequila, limón, triple sec', 1),
    (c_cocteles, 'margarita-de-cereza', 'Margarita de cereza', 'Tequila, limón, triple sec, sirope de cereza', 2),
    (c_cocteles, 'margarita-blue', 'Margarita Blue', 'Tequila, limón, triple sec y curazao', 3),
    (c_cocteles, 'mojito', 'Mojito', 'Ron blanco, hierbabuena, limón, Bretaña', 4),
    (c_cocteles, 'moscow-mule', 'Moscow Mule', 'Vodka, limón, ginger beer', 5),
    (c_cocteles, 'molotov', 'Molotov', 'Granadina de cereza, zumo de naranja, curazao, vodka', 6);
  insert into public.product_variants (product_id, name, price)
  select id, 'Cóctel', case slug when 'moscow-mule' then 26000 when 'molotov' then 24000 else 22000 end
  from public.products where category_id = c_cocteles;

  -- ── Otras bebidas ──
  insert into public.products (category_id, slug, name, contains_alcohol, sort) values
    (c_bebidas, 'agua', 'Agua', false, 1),
    (c_bebidas, 'coca-cola', 'Coca-Cola', false, 2),
    (c_bebidas, 'vive-100', 'Vive 100', false, 3),
    (c_bebidas, 'electrolit', 'Electrolit', false, 4),
    (c_bebidas, 'gatorade', 'Gatorade', false, 5),
    (c_bebidas, 'bretana', 'Bretaña 250 ml', false, 6),
    (c_bebidas, 'quate', 'Quate', false, 7);
  insert into public.product_variants (product_id, name, price, sort)
  select id, v.name, v.price, v.sort from public.products pr
  join (values
    ('agua', 'Botella', 3000, 1), ('coca-cola', 'Botella', 5000, 1), ('vive-100', 'Botella', 4000, 1),
    ('electrolit', 'Botella', 12000, 1), ('gatorade', 'Botella', 5000, 1), ('bretana', '250 ml', 3000, 1),
    ('quate', 'Pequeño', 6000, 1), ('quate', 'Grande', 10000, 2)
  ) as v(slug, name, price, sort) on v.slug = pr.slug;

  insert into public.products (category_id, slug, name, sort)
  values (c_bebidas, 'four-loko', 'Four Loko', 8) returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, 'Lata', 20000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, contains_alcohol, sort) values
    (g, 'Blue', true, 1), (g, 'Sandía', true, 2), (g, 'Green', true, 3), (g, 'Gold', true, 4),
    (g, 'Ponche de fruta', true, 5);

  insert into public.products (category_id, slug, name, sort)
  values (c_bebidas, 'like', 'Like', 9) returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, 'Lata', 7000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, contains_alcohol, sort) values
    (g, 'Citrus', true, 1), (g, 'Fusion Berries', true, 2), (g, 'Fresh Apple', true, 3);

  -- ── Mekato ──
  insert into public.products (category_id, slug, name, contains_alcohol, sort)
  values (c_mekato, 'papas-artesanales', 'Papas artesanales', false, 1) returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, 'Paquete', 6000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, sort) values
    (g, 'Caseras', 1), (g, 'Natural', 2), (g, 'Limón', 3), (g, 'Limón pimienta', 4);

  insert into public.products (category_id, slug, name, contains_alcohol, sort)
  values (c_mekato, 'platanitos', 'Platanitos', false, 2) returning id into p;
  insert into public.product_variants (product_id, name, price) values (p, 'Paquete', 6000);
  insert into public.option_groups (product_id, name, min_select, max_select, free_quantity, sort)
  values (p, 'Sabor', 1, 1, 1, 1) returning id into g;
  insert into public.options (group_id, name, sort) values (g, 'Natural', 1), (g, 'Limón', 2);

  insert into public.products (category_id, slug, name, contains_alcohol, sort) values
    (c_mekato, 'doritos-familiar', 'Doritos familiar', false, 3),
    (c_mekato, 'margarita-familiar', 'Papas Margarita familiar', false, 4),
    (c_mekato, 'de-todito-familiar', 'De Todito familiar', false, 5);
  insert into public.product_variants (product_id, name, price)
  select id, 'Familiar', 12000 from public.products where slug like '%-familiar';

  -- ── Botellas ──
  insert into public.products (category_id, slug, name, sort) values
    (c_botellas, 'ron-viejo-de-caldas-tradicional', 'Ron Viejo de Caldas Tradicional', 1),
    (c_botellas, 'ron-viejo-de-caldas-esencial', 'Ron Viejo de Caldas Esencial', 2),
    (c_botellas, 'aguardiente-azul', 'Aguardiente Antioqueño azul', 3),
    (c_botellas, 'aguardiente-verde', 'Aguardiente Antioqueño verde', 4),
    (c_botellas, 'aguardiente-rojo', 'Aguardiente Antioqueño rojo', 5);
  insert into public.product_variants (product_id, name, price, sort)
  select pr.id, v.name, case when v.name = 'Garrafa' and pr.slug = 'ron-viejo-de-caldas-tradicional'
                             then 180000 else v.price end, v.sort
  from public.products pr
  cross join (values ('Media', 50000, 1), ('Litro', 100000, 2), ('Garrafa', 170000, 3)) as v(name, price, sort)
  where pr.category_id = c_botellas;

  insert into public.products (category_id, slug, name, sort) values
    (c_botellas, 'jagermeister', 'Jägermeister', 10),
    (c_botellas, 'jack-daniels', 'Jack Daniel''s', 11),
    (c_botellas, 'absolut', 'Vodka Absolut', 12),
    (c_botellas, 'old-parr', 'Old Parr', 13),
    (c_botellas, 'jose-cuervo', 'José Cuervo', 14),
    (c_botellas, 'johnnie-walker', 'Johnnie Walker', 15),
    (c_botellas, 'jimador', 'Tequila Jimador', 16),
    (c_botellas, 'buchanans-master', 'Buchanan''s Master', 17);
  insert into public.product_variants (product_id, name, price)
  select pr.id, 'Botella', v.price from public.products pr
  join (values
    ('jagermeister', 165000), ('jack-daniels', 175000), ('absolut', 155000), ('old-parr', 195000),
    ('jose-cuervo', 140000), ('johnnie-walker', 125000), ('jimador', 135000), ('buchanans-master', 240000)
  ) as v(slug, price) on v.slug = pr.slug;

  -- ── Narguile (solo en mesa) ──
  insert into public.products (category_id, slug, name, description, contains_alcohol, modes, sort)
  values (c_narguile, 'narguile', 'Servicio de narguile',
          'Por hora, con 2 carbones y el líquido de tu elección. Se deja la cédula o $100.000 de depósito.',
          false, '{table}', 1) returning id into p;
  insert into public.product_variants (product_id, name, price, sort) values
    (p, 'Narguile sencilla · 1 hora', 35000, 1), (p, 'Narguile grande · 1 hora', 45000, 2);
  insert into public.option_groups (product_id, name, min_select, max_select, allow_repeat, sort)
  values (p, 'Carbón adicional', 0, 4, true, 1) returning id into g;
  insert into public.options (group_id, name, price_delta, sort) values (g, 'Carbón adicional', 10000, 1);

  -- ── Promoción: 2x1 de los miércoles en granizados ──
  insert into public.promotions (name, description, type, weekdays, category_ids)
  values ('2x1 de los miércoles', 'Todos los miércoles 2x1 en granizados de 8, 12 y 16 oz.', 'bogo', '{3}',
          array[c_granizados]);
end $$;

commit;
