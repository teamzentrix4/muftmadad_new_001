-- 018: Track collection_mode ('home' | 'lab') on lab_bookings so Lab Visit always has ₹0 collection fee

ALTER TABLE lab_bookings
  ADD COLUMN IF NOT EXISTS collection_mode text NOT NULL DEFAULT 'home'
  CHECK (collection_mode IN ('home', 'lab'));

UPDATE lab_bookings
SET collection_mode = 'lab'
WHERE address LIKE '[Lab Visit]%' AND collection_mode = 'home';
