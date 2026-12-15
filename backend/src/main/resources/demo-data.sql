-- Executed by DemoData after the accounts exist. All dates are relative to the first start.

INSERT INTO cared_person (name, address, district, area)
VALUES ('Eva', 'Hauptstraße 12, 4040 Linz', 'Linz-Urfahr', ST_MakePoint(14.2865, 48.3115)),
       ('Josef', 'Wiener Straße 48, 4020 Linz', 'Linz-Bulgariplatz', ST_MakePoint(14.3035, 48.2895)),
       ('Franz', 'Leonfeldner Straße 5, 4040 Linz', 'Linz-Urfahr', ST_MakePoint(14.2795, 48.3165)),
       ('Helga', 'Rudolfstraße 40, 4040 Linz', 'Linz-Urfahr', ST_MakePoint(14.2725, 48.3075)),
       ('Rosa', 'Hauptplatz 1, 4050 Traun', 'Traun', ST_MakePoint(14.2377, 48.2208));

INSERT INTO caregiver (cared_person_id, user_id, relation)
SELECT p.id, u.id, d.relation
FROM (VALUES ('Hauptstraße 12, 4040 Linz', 'james.s@beispiel.at', 'mother'),
             ('Wiener Straße 48, 4020 Linz', 'james.s@beispiel.at', 'father'),
             ('Leonfeldner Straße 5, 4040 Linz', 'anna.f@beispiel.at', 'father'),
             ('Rudolfstraße 40, 4040 Linz', 'walter.b@beispiel.at', 'partner'),
             ('Hauptplatz 1, 4050 Traun', 'peter.w@beispiel.at', 'mother')) AS d (address, email, relation)
JOIN app_user u ON u.email = d.email
JOIN cared_person p ON p.address = d.address;

INSERT INTO volunteer_profile (user_id, description, district, location, id_checked_at, police_checked_at, training_completed_at)
SELECT u.id, d.description, d.district, ST_MakePoint(d.lng, d.lat), now(), now(), now()
FROM (VALUES ('isabella.m@beispiel.at', 'Linz-Urfahr', 14.2760, 48.3190,
              'Ich bin Krankenpflegerin und arbeite im Schichtdienst. In meiner Freizeit gehe ich gerne spazieren und spiele Karten. Mit Menschen mit Demenz habe ich durch meinen Beruf viel Erfahrung.'),
             ('thomas.k@beispiel.at', 'Linz-Innenstadt', 14.2930, 48.3000,
              'Ich bin pensionierter Lehrer und habe viel Zeit. Ich begleite gerne zu Terminen und erledige Einkäufe.'),
             ('sabine.r@beispiel.at', 'Linz-Pöstlingberg', 14.2700, 48.3240,
              'Ich studiere Soziale Arbeit an der JKU und bringe gerne Abwechslung in den Alltag – mit Spaziergängen, Musik und Gesellschaftsspielen.'),
             ('lisa.h@beispiel.at', 'Traun', 14.2420, 48.2260, 'Ich habe am Nachmittag oft Zeit und gehe gerne spazieren.'),
             ('markus.b@beispiel.at', 'Traun', 14.2300, 48.2150, 'Ich bin in Pension und helfe gerne beim Einkaufen und bei Terminen.')
     ) AS d (email, district, lng, lat, description)
JOIN app_user u ON u.email = d.email;

UPDATE app_user SET approved_at = now() WHERE role = 'volunteer';

INSERT INTO volunteer_help_type (user_id, help_type)
SELECT u.id, d.help_type
FROM (VALUES ('isabella.m@beispiel.at', 'company'), ('isabella.m@beispiel.at', 'escort'),
             ('thomas.k@beispiel.at', 'escort'), ('thomas.k@beispiel.at', 'everyday'),
             ('sabine.r@beispiel.at', 'company'), ('sabine.r@beispiel.at', 'everyday'),
             ('lisa.h@beispiel.at', 'company'), ('lisa.h@beispiel.at', 'escort'), ('lisa.h@beispiel.at', 'everyday'),
             ('markus.b@beispiel.at', 'company'), ('markus.b@beispiel.at', 'escort'), ('markus.b@beispiel.at', 'everyday')) AS d (email, help_type)
JOIN app_user u ON u.email = d.email;

INSERT INTO volunteer_availability (user_id, weekday, day_part)
SELECT u.id, d.weekday, d.day_part
FROM (VALUES ('isabella.m@beispiel.at', 'tu', 'morning'), ('isabella.m@beispiel.at', 'th', 'evening'),
             ('isabella.m@beispiel.at', 'sa', 'morning'), ('isabella.m@beispiel.at', 'su', 'afternoon'),
             ('thomas.k@beispiel.at', 'mo', 'morning'), ('thomas.k@beispiel.at', 'tu', 'morning'),
             ('thomas.k@beispiel.at', 'we', 'morning'), ('thomas.k@beispiel.at', 'fr', 'morning'),
             ('sabine.r@beispiel.at', 'mo', 'afternoon'), ('sabine.r@beispiel.at', 'we', 'afternoon'),
             ('sabine.r@beispiel.at', 'fr', 'afternoon'), ('sabine.r@beispiel.at', 'sa', 'afternoon'),
             ('lisa.h@beispiel.at', 'mo', 'afternoon'), ('lisa.h@beispiel.at', 'we', 'afternoon'),
             ('lisa.h@beispiel.at', 'fr', 'afternoon'), ('markus.b@beispiel.at', 'tu', 'morning'),
             ('markus.b@beispiel.at', 'th', 'morning'), ('markus.b@beispiel.at', 'fr', 'afternoon')) AS d (email, weekday, day_part)
JOIN app_user u ON u.email = d.email;

INSERT INTO help_request (cared_person_id, created_by, volunteer_id, type, title, note, destination, starts_at, ends_at, status, created_at, updated_at)
SELECT p.id, c.user_id, v.id, d.type, d.title, d.note, d.destination,
       (current_date + d.day + d.start_time) AT TIME ZONE 'Europe/Vienna',
       (current_date + d.day + d.end_time) AT TIME ZONE 'Europe/Vienna',
       CASE WHEN v.id IS NULL THEN 'open' ELSE 'confirmed' END,
       now() + least(d.day, 0) * interval '1 day' - interval '3 days',
       CASE WHEN v.id IS NOT NULL THEN now() + least(d.day, 0) * interval '1 day' - interval '2 days' END
FROM (VALUES ('Hauptstraße 12, 4040 Linz', 'isabella.m@beispiel.at', 'company', 'Brettspielabend mit Eva', 'Eva spielt gern Brettspiele und erzählt gern vom Backen.', NULL, 2, time '17:00', time '20:00'),
             ('Hauptstraße 12, 4040 Linz', NULL, 'company', 'Spaziergang im Donaupark', 'Meine Mutter geht gern langsam spazieren und freut sich über ein Gespräch. Bitte holen Sie sie an der Haustür ab.', NULL, 4, '10:00', '11:30'),
             ('Hauptstraße 12, 4040 Linz', 'thomas.k@beispiel.at', 'escort', 'Begleitung zur Hausärztin', 'Termin um 10:00 Uhr.', 'Praxis Dr. Huber, Hauptplatz 5, 4020 Linz', 7, '09:30', '11:00'),
             ('Hauptstraße 12, 4040 Linz', 'isabella.m@beispiel.at', 'company', 'Brettspielabend', '', NULL, -5, '17:00', '19:00'),
             ('Wiener Straße 48, 4020 Linz', 'thomas.k@beispiel.at', 'everyday', 'Gemeinsam einkaufen', 'Josef hat eine Einkaufsliste vorbereitet.', NULL, 3, '09:00', '10:30'),
             ('Wiener Straße 48, 4020 Linz', NULL, 'everyday', 'Pakete von der Post holen', 'Der Abholschein liegt bereit.', NULL, 6, '14:00', '15:00'),
             ('Leonfeldner Straße 5, 4040 Linz', NULL, 'escort', 'Zum Kartenabend ins Gemeindezentrum', 'Franz möchte nicht allein gehen. Bitte bei der Haustür abholen.', 'Gemeindezentrum Urfahr, Hauptstraße 1, 4040 Linz', 1, '10:00', '12:00'),
             ('Rudolfstraße 40, 4040 Linz', NULL, 'everyday', 'Einkauf beim Supermarkt', 'Die Einkaufsliste liegt bereit.', NULL, 7, '09:00', '10:00')
     ) AS d (address, volunteer, type, title, note, destination, day, start_time, end_time)
JOIN cared_person p ON p.address = d.address
JOIN caregiver c ON c.cared_person_id = p.id
LEFT JOIN app_user v ON v.email = d.volunteer;

-- Past visits for the points and badges of Isabella
INSERT INTO help_request (cared_person_id, created_by, volunteer_id, type, title, destination, starts_at, ends_at, status, created_at, updated_at)
SELECT p.id, c.user_id, v.id, d.type, d.title, d.destination,
       (current_date - d.first_day - 14 * n + time '15:00') AT TIME ZONE 'Europe/Vienna',
       (current_date - d.first_day - 14 * n + time '16:30') AT TIME ZONE 'Europe/Vienna',
       'confirmed', now() - (d.first_day + 14 * n + 3) * interval '1 day', now() - (d.first_day + 14 * n + 2) * interval '1 day'
FROM (VALUES ('company', 'Kartenspielen mit Franz', NULL, 8, 6),
             ('escort', 'Begleitung zur Apotheke', 'Apotheke am Hauptplatz, 4020 Linz', 15, 2)) AS d (type, title, destination, first_day, visits)
CROSS JOIN LATERAL generate_series(0, d.visits - 1) AS n
JOIN cared_person p ON p.address = 'Leonfeldner Straße 5, 4040 Linz'
JOIN caregiver c ON c.cared_person_id = p.id
JOIN app_user v ON v.email = 'isabella.m@beispiel.at';
