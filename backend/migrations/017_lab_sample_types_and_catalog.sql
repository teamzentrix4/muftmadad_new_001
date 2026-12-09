-- 017: Normalized sample/specimen types, publish flag, and initial diagnostic test catalog

CREATE TABLE IF NOT EXISTS lab_sample_types (
  id bigserial PRIMARY KEY,
  name text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE lab_tests ADD COLUMN IF NOT EXISTS sample_type_id bigint REFERENCES lab_sample_types(id);
ALTER TABLE lab_tests ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

-- Seed standard diagnostic specimen types idempotently
INSERT INTO lab_sample_types (name, description, is_active) VALUES
  ('Serum', 'Separated liquid blood fraction used for biochemistry, hormones, vitamins & organ panels', true),
  ('Whole Blood', 'Unseparated venous or capillary blood for haematology, HbA1c & blood grouping', true),
  ('EDTA Blood', 'Anticoagulated blood in EDTA vacutainer for CBC, ESR & blood counts', true),
  ('Plasma', 'Anticoagulated plasma sample for fasting/PP glucose, coagulation & electrolytes', true),
  ('Urine', 'Midstream or 24-hour urine specimen for routine microscopy, culture & renal markers', true),
  ('Stool', 'Fresh stool specimen for routine microscopy, occult blood & ova/parasite screening', true),
  ('Sputum', 'Lower respiratory specimen for AFB, culture & sensitivity testing', true),
  ('Swab', 'Throat, nasal, or wound swab for bacterial/viral culture & rapid antigen testing', true),
  ('CSF', 'Cerebrospinal fluid collected via lumbar puncture (Lab Visit / Hospital collection)', true),
  ('Other', 'Specialized diagnostic specimens handled at partner laboratories', true)
ON CONFLICT (name) DO NOTHING;

-- Ensure any existing custom sample_type strings in lab_tests exist in lab_sample_types
INSERT INTO lab_sample_types (name, is_active)
SELECT DISTINCT TRIM(sample_type), true
FROM lab_tests
WHERE TRIM(sample_type) <> ''
ON CONFLICT (name) DO NOTHING;

-- Map existing lab_tests rows to their matching sample_type_id
UPDATE lab_tests t
SET sample_type_id = st.id
FROM lab_sample_types st
WHERE t.sample_type_id IS NULL
  AND LOWER(TRIM(t.sample_type)) = LOWER(TRIM(st.name));

-- Seed realistic diagnostic tests & packages only if missing by name (preserves existing data)
INSERT INTO lab_tests (name, kind, price, sample_type, sample_type_id, preparation, includes, turnaround_hours, is_active, is_published, home_collection)
SELECT v.name, v.kind, v.price, v.sample_type, st.id, v.preparation, v.includes, v.turnaround_hours, true, true, v.home_collection
FROM (VALUES
  ('Liver Function Test (LFT)', 'test', 550.00, 'Serum', '8-10 hours fasting recommended', 'Bilirubin (Total/Direct/Indirect), SGOT, SGPT, ALP, Total Protein, Albumin', 12, true),
  ('Kidney Function Test (KFT)', 'test', 600.00, 'Serum', 'No special fasting required', 'Blood Urea, Serum Creatinine, Uric Acid, Electrolytes (Na, K, Cl)', 12, true),
  ('Thyroid Profile (T3, T4, TSH)', 'test', 500.00, 'Serum', 'Morning sample preferred', 'Triiodothyronine (T3), Thyroxine (T4), Thyroid Stimulating Hormone (TSH)', 12, true),
  ('Lipid Profile', 'test', 650.00, 'Serum', '10-12 hours overnight fasting required', 'Total Cholesterol, Triglycerides, HDL, LDL, VLDL', 12, true),
  ('Vitamin D (25-Hydroxy)', 'test', 1100.00, 'Serum', 'No special preparation required', '25-OH Cholecalciferol quantitative assay', 24, true),
  ('Vitamin B12', 'test', 900.00, 'Serum', 'Overnight fasting preferred', 'Serum Cyanocobalamin level', 24, true),
  ('Serum Calcium', 'test', 250.00, 'Serum', 'No special preparation required', 'Total Serum Calcium', 8, true),
  ('Serum Uric Acid', 'test', 250.00, 'Serum', 'No special preparation required', 'Serum Uric Acid level for gout & renal evaluation', 8, true),
  ('Complete Blood Count (CBC)', 'test', 320.00, 'EDTA Blood', 'No fasting required', 'Hemoglobin, RBC, WBC, Platelets, Differential Count, MCV, MCH', 6, true),
  ('ESR (Erythrocyte Sedimentation Rate)', 'test', 150.00, 'EDTA Blood', 'No fasting required', 'Westergren ESR inflammation marker', 6, true),
  ('HbA1c (Glycated Hemoglobin)', 'test', 450.00, 'Whole Blood', 'No fasting required', '3-month average blood glucose control & eAG', 12, true),
  ('Blood Group & Rh Typing', 'test', 180.00, 'Whole Blood', 'No fasting required', 'ABO grouping and Rh(D) factor', 6, true),
  ('Fasting Blood Sugar (FBS)', 'test', 120.00, 'Plasma', '8-12 hours overnight fasting required (water allowed)', 'Fluoride plasma fasting glucose', 6, true),
  ('Post Prandial Blood Sugar (PPBS)', 'test', 120.00, 'Plasma', 'Sample collected exactly 2 hours after meal', '2-hour post-meal plasma glucose', 6, true),
  ('Urine Routine & Microscopy', 'test', 180.00, 'Urine', 'Collect clean-catch midstream morning urine', 'Physical, chemical (glucose, protein, ketones) & microscopic exam', 6, true),
  ('Urine Culture & Sensitivity', 'test', 550.00, 'Urine', 'Sterile container midstream sample before antibiotics', 'Aerobic bacterial culture and antibiotic sensitivity panel', 48, true),
  ('Urine Microalbumin', 'test', 480.00, 'Urine', 'First morning spot urine preferred', 'Early diabetic nephropathy screening', 12, true),
  ('Stool Routine & Microscopy', 'test', 220.00, 'Stool', 'Collect fresh sample in clean sterile container', 'Ova, cysts, parasites, pus cells & occult blood check', 12, true),
  ('Sputum AFB & Culture', 'test', 450.00, 'Sputum', 'Early morning deep cough specimen', 'Acid-fast bacilli smear and respiratory culture', 48, true),
  ('Throat Swab Culture', 'test', 480.00, 'Swab', 'Avoid antiseptic mouthwash before collection', 'Bacterial pathogen isolation and sensitivity', 48, true),
  ('CSF Routine & Biochemistry', 'test', 1400.00, 'CSF', 'Hospital / diagnostic centre collection only', 'CSF protein, glucose, cell count & microscopy', 24, false),
  ('MuftMadad Essential Full Body Checkup', 'package', 1499.00, 'Serum', '10-12 hours overnight fasting required', 'LFT, KFT, Lipid Profile, Thyroid (TSH), Fasting Glucose & Vitamin Screen', 24, true)
) AS v(name, kind, price, sample_type, preparation, includes, turnaround_hours, home_collection)
JOIN lab_sample_types st ON LOWER(st.name) = LOWER(v.sample_type)
WHERE NOT EXISTS (
  SELECT 1 FROM lab_tests existing WHERE LOWER(TRIM(existing.name)) = LOWER(TRIM(v.name))
);
