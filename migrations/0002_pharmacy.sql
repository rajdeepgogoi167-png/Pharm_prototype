-- One neighbourhood pharmacy: shared shop profile, licences, medicines, batches.
-- Public pages read these rows. Owner writes go through authenticated server functions.

create table if not exists pharmacy_profile (
  id text primary key,
  owner_user_id text,
  name text not null,
  city text not null,
  address text not null,
  phone_display text not null,
  phone_tel text not null,
  hours text not null,
  maps text not null,
  licence_holder text not null,
  pharmacist_name text not null,
  pharmacist_qualification text not null,
  pharmacist_registration text not null,
  pharmacist_photo text not null,
  interior_photo text not null,
  stock_updated_on date,
  sample_data boolean not null default true
);

create table if not exists pharmacy_licences (
  id text primary key,
  form text not null,
  number text not null,
  sort_order integer not null default 0
);

create table if not exists medicines (
  id text primary key,
  brand text not null,
  generic text not null,
  manufacturer text not null,
  category text not null,
  mrp numeric not null,
  prescription boolean not null default false,
  low_limit integer not null default 0
);

create table if not exists batches (
  id text primary key,
  medicine_id text not null references medicines (id) on delete cascade,
  batch_number text not null,
  expiry_date date not null,
  quantity integer not null default 0,
  mrp numeric not null
);

create index if not exists batches_medicine_id_idx on batches (medicine_id);

insert into pharmacy_profile (
  id, owner_user_id, name, city, address, phone_display, phone_tel, hours, maps,
  licence_holder, pharmacist_name, pharmacist_qualification, pharmacist_registration,
  pharmacist_photo, interior_photo, stock_updated_on, sample_data
) values (
  'shop',
  null,
  'Sharma Pharmacy',
  'Lucknow',
  '14, Civil Lines, Lucknow, Uttar Pradesh 226001',
  '+91 98765 43210',
  '+919876543210',
  '8:00 AM – 10:00 PM',
  'https://maps.google.com/?q=Civil+Lines+Lucknow',
  'Anil Sharma',
  'Meera Sharma',
  'B.Pharm',
  'UPPC-DEMO-45218',
  '/brand/pharmacist.jpg',
  '/brand/interior.jpg',
  '2026-12-29',
  true
) on conflict (id) do nothing;

insert into pharmacy_licences (id, form, number, sort_order) values
  ('form-20', 'Form 20', 'UP/LKO/20/DEMO/1842', 1),
  ('form-21', 'Form 21', 'UP/LKO/21/DEMO/1843', 2)
on conflict (id) do nothing;

insert into medicines (id, brand, generic, manufacturer, category, mrp, prescription, low_limit) values
  ('crocin', 'Crocin 500', 'Paracetamol', 'GSK', 'OTC', 32, false, 40),
  ('dolo', 'Dolo 650', 'Paracetamol', 'Micro Labs', 'OTC', 34, false, 30),
  ('amox', 'Mox 500', 'Amoxicillin', 'Sun Pharma', 'Prescription', 118, true, 20),
  ('azee', 'Azee 500', 'Azithromycin', 'Cipla', 'Prescription', 132, true, 12),
  ('chyawan', 'Chyawanprash', 'Herbal tonic', 'Dabur', 'Ayurvedic', 340, false, 6),
  ('liv52', 'Liv.52', 'Herbal liver support', 'Himalaya', 'Ayurvedic', 185, false, 8),
  ('baby', 'Babygesic', 'Paracetamol drops', 'Mankind', 'Baby Care', 48, false, 10),
  ('diaper', 'SoftCare Diapers', 'Infant diapers', 'SoftCare', 'Baby Care', 499, false, 6),
  ('ors', 'Electral', 'ORS', 'FDC', 'Wellness', 22, false, 20),
  ('vitd', 'Uprise-D3', 'Cholecalciferol', 'Alkem', 'Wellness', 96, false, 15),
  ('cetri', 'Okacet', 'Cetirizine', 'Cipla', 'OTC', 26, false, 25),
  ('ashwa', 'Ashwagandha', 'Withania somnifera', 'Himalaya', 'Ayurvedic', 210, false, 8)
on conflict (id) do nothing;

insert into batches (id, medicine_id, batch_number, expiry_date, quantity, mrp) values
  ('crocin-a', 'crocin', 'DEMO-CR-118', '2028-04-30', 160, 32),
  ('crocin-b', 'crocin', 'DEMO-CR-204', '2027-11-15', 80, 32),
  ('dolo-a', 'dolo', 'DEMO-DL-077', '2027-01-18', 18, 34),
  ('amox-a', 'amox', 'DEMO-MX-331', '2027-09-12', 64, 118),
  ('azee-a', 'azee', 'DEMO-AZ-019', '2026-10-31', 8, 132),
  ('chyawan-a', 'chyawan', 'DEMO-CH-552', '2027-02-10', 22, 340),
  ('liv-a', 'liv52', 'DEMO-LV-090', '2027-07-22', 9, 185),
  ('baby-a', 'baby', 'DEMO-BG-014', '2027-12-05', 36, 48),
  ('diaper-a', 'diaper', 'DEMO-SC-441', '2028-01-20', 4, 499),
  ('ors-a', 'ors', 'DEMO-EL-260', '2028-06-01', 80, 22),
  ('vitd-a', 'vitd', 'DEMO-UD-083', '2027-03-08', 14, 96),
  ('cetri-a', 'cetri', 'DEMO-OK-701', '2028-02-14', 110, 26),
  ('ashwa-a', 'ashwa', 'DEMO-AS-128', '2027-10-09', 16, 210),
  ('ashwa-b', 'ashwa', 'DEMO-AS-044', '2026-11-20', 6, 210)
on conflict (id) do nothing;
