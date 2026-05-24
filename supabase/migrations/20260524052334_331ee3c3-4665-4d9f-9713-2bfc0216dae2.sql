
CREATE TABLE public.cases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  case_reference TEXT NOT NULL UNIQUE,
  patient_name TEXT NOT NULL,
  insurer TEXT NOT NULL,
  tpa TEXT NOT NULL,
  diagnosis TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted',
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  activity_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT,
  query_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  assigned_clerk UUID
);

CREATE INDEX idx_cases_status ON public.cases(status);
CREATE INDEX idx_cases_created_at ON public.cases(created_at DESC);
CREATE INDEX idx_cases_assigned_clerk ON public.cases(assigned_clerk);

ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;

-- Open policies for the pre-auth demo phase.
-- TODO(auth): replace with per-clerk policies once Google sign-in lands:
--   USING (assigned_clerk = auth.uid())
CREATE POLICY "Cases are readable by anyone (pre-auth demo)"
  ON public.cases FOR SELECT USING (true);
CREATE POLICY "Cases are writable by anyone (pre-auth demo)"
  ON public.cases FOR INSERT WITH CHECK (true);
CREATE POLICY "Cases are updatable by anyone (pre-auth demo)"
  ON public.cases FOR UPDATE USING (true);

-- Seed: 9 cases, varied wait times, one flagged.
INSERT INTO public.cases (case_reference, patient_name, insurer, tpa, diagnosis, status, checklist, summary, query_text, created_at, resolved_at) VALUES
('GL-1044', 'Kavitha Subramaniam', 'Great Eastern', 'MediLink', 'Cholelithiasis (K80.20)', 'query_pending',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true},{"field":"Pre-existing history check","present":false}]'::jsonb,
  'Cholelithiasis admission, Great Eastern, insurer queried pre-existing history, Tabby is ready to clarify.',
  'Insurer requests clarification on a possible pre-existing condition noted in 2024 admission.',
  now() - interval '102 minutes', NULL),
('GL-1042', 'Aisyah binti Rahman', 'AIA', 'MediExpress', 'Acute appendicitis (K35.80)', 'submitted',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true}]'::jsonb,
  'Appendicitis admission, AIA, all documents complete, ready to submit.', NULL,
  now() - interval '38 minutes', NULL),
('GL-1043', 'Tan Wei Ming', 'Etiqa Takaful', 'PMCare', 'Type 2 diabetes (E11.9)', 'submitted',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true},{"field":"Shariah-compliance field","present":false}]'::jsonb,
  'Diabetes admission, Etiqa Takaful, missing Shariah-compliance field, upload a referral to fill it.', NULL,
  now() - interval '71 minutes', NULL),
('GL-1045', 'Mohd Faizal bin Yusof', 'Great Eastern', 'MediLink', 'Hypertensive crisis (I16.9)', 'submitted',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true},{"field":"Pre-existing history check","present":true}]'::jsonb,
  'Hypertensive crisis, Great Eastern, all documents complete, ready to submit.', NULL,
  now() - interval '22 minutes', NULL),
('GL-1046', 'Lim Suet Fong', 'AIA', 'MediExpress', 'Pneumonia (J18.9)', 'approved',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true}]'::jsonb,
  'Pneumonia admission, AIA, cleared cleanly.', NULL,
  now() - interval '240 minutes', now() - interval '195 minutes'),
('GL-1047', 'Nurul Huda binti Ismail', 'Etiqa Takaful', 'PMCare', 'Cesarean delivery (O82)', 'approved',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true},{"field":"Shariah-compliance field","present":true}]'::jsonb,
  'Cesarean delivery, Etiqa Takaful, cleared cleanly.', NULL,
  now() - interval '320 minutes', now() - interval '280 minutes'),
('GL-1048', 'Rajesh Kumar a/l Murugan', 'Great Eastern', 'MediLink', 'Inguinal hernia repair (K40.90)', 'approved',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true},{"field":"Pre-existing history check","present":true}]'::jsonb,
  'Hernia repair, Great Eastern, cleared cleanly.', NULL,
  now() - interval '410 minutes', now() - interval '380 minutes'),
('GL-1049', 'Chong Mei Ling', 'AIA', 'MediExpress', 'Migraine, intractable (G43.911)', 'approved',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true}]'::jsonb,
  'Migraine admission, AIA, cleared cleanly.', NULL,
  now() - interval '180 minutes', now() - interval '160 minutes'),
('GL-1050', 'Siti Aminah binti Hassan', 'Etiqa Takaful', 'PMCare', 'Cataract, age-related (H25.9)', 'approved',
  '[{"field":"Diagnosis code","present":true},{"field":"Doctor note","present":true},{"field":"Patient IC","present":true},{"field":"Shariah-compliance field","present":true}]'::jsonb,
  'Cataract surgery, Etiqa Takaful, cleared cleanly.', NULL,
  now() - interval '520 minutes', now() - interval '495 minutes');
