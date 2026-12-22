-- Sample routes and packages so the app is not empty on first start.
-- Every row here has sample = TRUE. Remove them all with the
-- "Remove sample data" button on the Routes page (or DELETE /api/samples).
-- To never load them (e.g. in production), leave classpath:db/samples out of
-- spring.flyway.locations.

INSERT INTO routes (name, sample, created_at) VALUES
    ('București – München', TRUE, CURRENT_TIMESTAMP),
    ('Iași – Köln', TRUE, CURRENT_TIMESTAMP),
    ('Brașov – Stuttgart', TRUE, CURRENT_TIMESTAMP);

INSERT INTO route_cities (route_id, sort_order, name)
SELECT r.id, v.sort_order, v.name
FROM routes r
CROSS JOIN (VALUES
    (0, 'București'), (1, 'Pitești'), (2, 'Râmnicu Vâlcea'), (3, 'Sibiu'), (4, 'Deva'),
    (5, 'Arad'), (6, 'Budapest'), (7, 'Wien'), (8, 'Linz'), (9, 'Salzburg'), (10, 'München')
) AS v (sort_order, name)
WHERE r.name = 'București – München';

INSERT INTO route_cities (route_id, sort_order, name)
SELECT r.id, v.sort_order, v.name
FROM routes r
CROSS JOIN (VALUES
    (0, 'Iași'), (1, 'Suceava'), (2, 'Bistrița'), (3, 'Cluj-Napoca'), (4, 'Oradea'),
    (5, 'Budapest'), (6, 'Wien'), (7, 'Nürnberg'), (8, 'Frankfurt am Main'), (9, 'Köln')
) AS v (sort_order, name)
WHERE r.name = 'Iași – Köln';

INSERT INTO route_cities (route_id, sort_order, name)
SELECT r.id, v.sort_order, v.name
FROM routes r
CROSS JOIN (VALUES
    (0, 'Brașov'), (1, 'Făgăraș'), (2, 'Sibiu'), (3, 'Alba Iulia'), (4, 'Cluj-Napoca'),
    (5, 'Oradea'), (6, 'Budapest'), (7, 'Wien'), (8, 'Salzburg'), (9, 'München'),
    (10, 'Augsburg'), (11, 'Ulm'), (12, 'Stuttgart')
) AS v (sort_order, name)
WHERE r.name = 'Brașov – Stuttgart';

-- Obviously fake customers. Phone numbers use made-up digits.
INSERT INTO packages (code, customer_name, phone, route_id, from_city_id, to_city_id, price_eur, weight_kg, sample, created_at)
SELECT v.code, v.customer_name, v.phone, r.id, f.id, t.id, v.price_eur, v.weight_kg, TRUE,
       CURRENT_TIMESTAMP - v.days_ago * INTERVAL '1' DAY
FROM (VALUES
    ('7KQ2MXRA4P', 'Max Mustermann (sample)',  '+49 000 0000001', 'București – München', 'București', 'München',           CAST(85.00 AS NUMERIC(10, 2)), CAST(12.5 AS NUMERIC(8, 2)), 6),
    ('H3NW8TZEVB', 'Ion Exemplu (sample)',     '+40 700 000 002', 'București – München', 'Wien',      'Pitești',           CAST(60.00 AS NUMERIC(10, 2)), CAST(NULL AS NUMERIC(8, 2)), 4),
    ('R9CF2YJK6D', 'Erika Musterfrau (sample)', '+49 000 0000003', 'Iași – Köln',        'Iași',      'Köln',              CAST(110.50 AS NUMERIC(10, 2)), CAST(23 AS NUMERIC(8, 2)), 3),
    ('W4PT7HQX3N', 'Jane Example (sample)',    '+40 700 000 004', 'Iași – Köln',        'Cluj-Napoca', 'Frankfurt am Main', CAST(75.00 AS NUMERIC(10, 2)), CAST(4.2 AS NUMERIC(8, 2)), 2),
    ('E8ZB5MUG2K', 'Test Testescu (sample)',   '+40 700 000 005', 'Brașov – Stuttgart', 'Brașov',    'Stuttgart',         CAST(95.00 AS NUMERIC(10, 2)), CAST(18 AS NUMERIC(8, 2)), 1),
    ('X2VD9RSA7F', 'John Doe (sample)',        '+43 000 000 006', 'Brașov – Stuttgart', 'München',   'Sibiu',             CAST(70.00 AS NUMERIC(10, 2)), CAST(NULL AS NUMERIC(8, 2)), 0)
) AS v (code, customer_name, phone, route_name, from_city, to_city, price_eur, weight_kg, days_ago)
JOIN routes r ON r.name = v.route_name
JOIN route_cities f ON f.route_id = r.id AND f.name = v.from_city
JOIN route_cities t ON t.route_id = r.id AND t.name = v.to_city;
