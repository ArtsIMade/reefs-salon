ALTER TABLE appointments ADD COLUMN nail_polish_color TEXT;

CREATE TABLE appointment_customer_access (
  appointment_id INTEGER PRIMARY KEY REFERENCES appointments(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE
);
