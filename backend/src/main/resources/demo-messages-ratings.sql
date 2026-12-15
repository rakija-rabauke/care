-- Executed by DemoData after the accounts and requests exist

INSERT INTO message (sender_id, recipient_id, text, sent_at, read_at)
SELECT s.id, r.id, d.text, now() - d.ago::interval, CASE WHEN d.is_read THEN now() - d.ago::interval END
FROM (VALUES ('isabella.m@beispiel.at', 'james.s@beispiel.at', 'Hallo James, ich freue mich schon auf den Brettspielabend mit Eva!', '26 hours', true),
             ('james.s@beispiel.at', 'isabella.m@beispiel.at', 'Danke! Eva freut sich auch. Bitte läuten Sie zweimal, sie hört schlecht.', '25 hours', true),
             ('isabella.m@beispiel.at', 'james.s@beispiel.at', 'Mache ich. Soll ich ein Kartenspiel mitbringen?', '24 hours', false),
             ('thomas.k@beispiel.at', 'james.s@beispiel.at', 'Ich hole Eva um 9:15 Uhr ab.', '48 hours', true)
     ) AS d (sender, recipient, text, ago, is_read)
JOIN app_user s ON s.email = d.sender
JOIN app_user r ON r.email = d.recipient;

CREATE TEMPORARY TABLE demo_visit ON COMMIT DROP AS
SELECT r.id, r.created_by, r.title, r.ends_at, row_number() OVER (PARTITION BY r.title ORDER BY r.starts_at DESC) AS nr
FROM help_request r
JOIN app_user v ON v.id = r.volunteer_id
WHERE v.email = 'isabella.m@beispiel.at' AND r.status = 'confirmed' AND r.ends_at < now()
    AND r.title IN ('Kartenspielen mit Franz', 'Brettspielabend');

INSERT INTO rating (request_id, created_by, stars, comment, is_public, created_at)
SELECT v.id, v.created_by, d.stars, d.comment, true, v.ends_at + interval '3 hours'
FROM (VALUES (1, 5, 'Mein Vater hat den ganzen Abend von den Kartenspielen erzählt. Vielen Dank!'),
             (2, 5, 'Sehr geduldig und freundlich.'),
             (3, 4, 'Alles hat gut geklappt.')) AS d (nr, stars, comment)
JOIN demo_visit v ON v.nr = d.nr AND v.title = 'Kartenspielen mit Franz';

INSERT INTO rating_good (request_id, good)
SELECT v.id, d.good
FROM (VALUES (1, 'friendly'), (1, 'listened'), (2, 'patient'), (2, 'friendly'), (3, 'punctual')) AS d (nr, good)
JOIN demo_visit v ON v.nr = d.nr AND v.title = 'Kartenspielen mit Franz';

-- James can read the report of the last visit and still has to rate it
INSERT INTO visit_report (request_id, took_place, stars, mood, food, comment, created_at)
SELECT v.id, true, 5, 'good', 'enough', 'Eva war gut gelaunt und hat zweimal gewonnen. Am Ende war sie etwas müde.', v.ends_at + interval '1 hour'
FROM demo_visit v
WHERE v.title = 'Brettspielabend';
