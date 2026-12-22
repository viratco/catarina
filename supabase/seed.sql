-- Starting data for Catarina. Run once after 0001_schema.sql.
-- Everything here can be changed later from the staff Setup screen (/staff/setup)
-- or the Supabase table editor, without touching code.
--
-- Wi-Fi values and the breakfast menu below are PLACEHOLDERS / DEMO data.

insert into public.settings (id, property_name, staff_phone, breakfast_hours, show_prices)
values (true, 'Catarina by Sandane Homes', '', '8:00 am to 11:00 am', true)
on conflict (id) do nothing;

insert into public.rooms (number, name, wifi_ssid, wifi_password) values
  (1, 'Room 1', 'Catarina-Guest', 'change-me'),
  (2, 'Room 2', 'Catarina-Guest', 'change-me'),
  (3, 'Room 3', 'Catarina-Guest', 'change-me'),
  (4, 'Room 4', 'Catarina-Guest', 'change-me'),
  (5, 'Room 5', 'Catarina-Guest', 'change-me')
on conflict (number) do nothing;

-- Demo breakfast menu: replace with the real menu and prices when it is ready.
insert into public.menu_items (category, name, description, price, veg, sort)
select * from (values
  ('Indian',      'Aloo paratha',          'Two parathas with curd, pickle and butter (demo)', 180.00, true,  10),
  ('Indian',      'Poha',                  'Flattened rice with peanuts, onion and lemon (demo)', 120.00, true, 20),
  ('Indian',      'Chole bhature',         'Two bhature with chickpea curry (demo)',         220.00, true,  30),
  ('Eggs',        'Masala omelette',       'Two eggs, onion, tomato, chilli, with toast (demo)', 160.00, false, 40),
  ('Eggs',        'Eggs to order',         'Fried, scrambled or boiled, with toast (demo)',  150.00, false, 50),
  ('Continental', 'Toast, butter and jam', 'Four slices (demo)',                              90.00, true,  60),
  ('Continental', 'Cornflakes with milk',  'Hot or cold milk (demo)',                         100.00, true,  70),
  ('Continental', 'Fresh fruit plate',     'Seasonal fruit (demo)',                           140.00, true,  80),
  ('Drinks',      'Masala chai',           'Pot for one (demo)',                               60.00, true,  90),
  ('Drinks',      'Filter coffee',         '(demo)',                                           80.00, true, 100),
  ('Drinks',      'Fresh lime soda',       'Sweet, salted or mixed (demo)',                    90.00, true, 110)
) as v(category, name, description, price, veg, sort)
where not exists (select 1 from public.menu_items);

-- Shared spaces with their own QR code (src/lib/places.ts). Same Wi-Fi as Room 1 to start with.
insert into public.rooms (number, name, wifi_ssid, wifi_password)
select v.number, v.name, coalesce(r.wifi_ssid, ''), coalesce(r.wifi_password, '')
from (values (101, 'Pool table'), (102, 'Terrace')) as v (number, name)
left join public.rooms r on r.number = 1
on conflict (number) do nothing;
