-- Link a public booking to the client row it creates within the same D1 batch.
ALTER TABLE clients ADD COLUMN booking_reference TEXT;
CREATE UNIQUE INDEX idx_clients_booking_reference ON clients (booking_reference)
WHERE booking_reference IS NOT NULL;
