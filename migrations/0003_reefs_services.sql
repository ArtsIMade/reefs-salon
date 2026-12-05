-- Retire the starter services while keeping their names on existing bookings.
UPDATE services SET active = 0
WHERE (id, name) IN (
  (1, 'Gel Manicure'),
  (2, 'Classic Manicure'),
  (3, 'Spa Pedicure'),
  (4, 'Polish Change'),
  (5, 'Nail Art Chat'),
  (6, 'Mani + Pedi Package')
);

INSERT INTO services (name, duration, price, category) VALUES
  ('Classic Express Facial', 30, 60, 'Facials'),
  ('Deep Cleansing Facial', 60, 110, 'Facials'),
  ('Microdermabrasion Treatment', 45, 130, 'Facials'),
  ('Hydra-Infusion Facial', 60, 175, 'Facials');
