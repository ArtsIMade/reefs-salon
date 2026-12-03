-- 0002: TEST DATA ONLY. Every person, email and phone here is made up
-- (example.com emails, 555-01xx phones). Never put a real customer here.
INSERT OR IGNORE INTO _meta (key, value) VALUES ('appointment_counter', '0');
INSERT OR IGNORE INTO _meta (key, value) VALUES ('appointment_prefix', 'APT');

INSERT INTO staff (id, name, email, title, color) VALUES
  (1, 'Mai', 'mai@example.com', 'Nail Artist', '#db2777'),
  (2, 'Linh', 'linh@example.com', 'Nail Technician', '#0d9488'),
  (3, 'Rosa', 'rosa@example.com', 'Spa Therapist', '#d97706'),
  (4, 'Kim', 'kim@example.com', 'Junior Technician', '#7c3aed');

INSERT INTO services (id, name, description, duration, price, color, category) VALUES
  (1, 'Gel Manicure', 'Shape, cuticle care and long-lasting gel colour', 60, 45, '#db2777', 'Hands'),
  (2, 'Classic Manicure', 'Shape, cuticle care and regular polish', 30, 25, '#0d9488', 'Hands'),
  (3, 'Spa Pedicure', 'Soak, scrub, massage and polish', 90, 60, '#d97706', 'Feet'),
  (4, 'Polish Change', 'New colour, no shaping', 15, 12, '#7c3aed', 'Quick'),
  (5, 'Nail Art Chat', 'Talk through a nail art idea before booking', 30, 0, '#6b7280', 'Quick'),
  (6, 'Mani + Pedi Package', 'Gel manicure and spa pedicure together', 120, 95, '#be185d', 'Packages');

INSERT INTO clients (id, name, email, phone) VALUES
  (1, 'Test Customer A', 'test.a@example.com', '555-0101'),
  (2, 'Test Customer B', 'test.b@example.com', '555-0102'),
  (3, 'Test Customer C', 'test.c@example.com', '555-0103'),
  (4, 'Test Customer D', 'test.d@example.com', '555-0104');

INSERT INTO products (id, name, brand, category, price, cost, stock) VALUES
  (1, 'Cuticle Oil', 'Demo Brand', 'Nail Care', 9.99, 4.00, 25),
  (2, 'Gel Top Coat', 'Demo Brand', 'Polish', 14.99, 6.50, 40),
  (3, 'Hand Cream', 'Demo Brand', 'Skin Care', 12.99, 5.00, 18),
  (4, 'Nail File Set', 'Demo Brand', 'Tools', 6.99, 2.50, 3);
