CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  share_email boolean NOT NULL DEFAULT false,
  share_phone boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, share_email, share_phone) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Students can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  monthly_rent_kes integer NOT NULL,
  accommodation_type text NOT NULL,
  city text NOT NULL,
  neighborhood text NOT NULL,
  university text,
  distance_km numeric(6,2),
  availability text NOT NULL DEFAULT 'available',
  available_from date,
  bedrooms integer NOT NULL DEFAULT 1,
  bathrooms integer NOT NULL DEFAULT 1,
  amenities text[] NOT NULL DEFAULT '{}',
  landlord_display_name text NOT NULL DEFAULT 'Nestly demonstration landlord',
  is_demo boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX properties_city_idx ON public.properties (city);
CREATE INDEX properties_rent_idx ON public.properties (monthly_rent_kes);
CREATE INDEX properties_created_at_idx ON public.properties (created_at desc);
GRANT SELECT ON public.properties TO anon, authenticated;
GRANT ALL ON public.properties TO service_role;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published properties" ON public.properties FOR SELECT TO anon, authenticated USING (is_published = true);

CREATE TABLE public.property_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  alt_text text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX property_images_property_id_idx ON public.property_images (property_id, sort_order);
GRANT SELECT ON public.property_images TO anon, authenticated;
GRANT ALL ON public.property_images TO service_role;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read images for published properties" ON public.property_images FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.is_published = true));

CREATE TABLE public.saved_properties (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, property_id)
);

CREATE INDEX saved_properties_property_id_idx ON public.saved_properties (property_id);
GRANT SELECT, INSERT, DELETE ON public.saved_properties TO authenticated;
GRANT ALL ON public.saved_properties TO service_role;
ALTER TABLE public.saved_properties ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can read own saved properties" ON public.saved_properties FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Students can save properties" ON public.saved_properties FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Students can remove own saved properties" ON public.saved_properties FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.recently_viewed (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, property_id)
);

CREATE INDEX recently_viewed_property_id_idx ON public.recently_viewed (property_id);
CREATE INDEX recently_viewed_user_viewed_idx ON public.recently_viewed (user_id, viewed_at desc);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recently_viewed TO authenticated;
GRANT ALL ON public.recently_viewed TO service_role;
ALTER TABLE public.recently_viewed ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can manage own recently viewed" ON public.recently_viewed FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  message text NOT NULL,
  share_email boolean NOT NULL DEFAULT false,
  share_phone boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'sent',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX enquiries_student_created_idx ON public.enquiries (student_id, created_at desc);
CREATE INDEX enquiries_property_id_idx ON public.enquiries (property_id);
GRANT SELECT, INSERT ON public.enquiries TO authenticated;
GRANT ALL ON public.enquiries TO service_role;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can read own enquiries" ON public.enquiries FOR SELECT TO authenticated USING (student_id = (select auth.uid()));
CREATE POLICY "Students can create own enquiries" ON public.enquiries FOR INSERT TO authenticated WITH CHECK (student_id = (select auth.uid()));

CREATE TABLE public.account_recovery_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone text,
  details text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX account_recovery_requests_created_idx ON public.account_recovery_requests (created_at desc);
GRANT INSERT ON public.account_recovery_requests TO anon, authenticated;
GRANT ALL ON public.account_recovery_requests TO service_role;
ALTER TABLE public.account_recovery_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit account recovery request" ON public.account_recovery_requests FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE TABLE public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX account_deletion_requests_student_created_idx ON public.account_deletion_requests (student_id, created_at desc);
GRANT SELECT, INSERT ON public.account_deletion_requests TO authenticated;
GRANT ALL ON public.account_deletion_requests TO service_role;
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can read own deletion requests" ON public.account_deletion_requests FOR SELECT TO authenticated USING (student_id = (select auth.uid()));
CREATE POLICY "Students can request own account deletion" ON public.account_deletion_requests FOR INSERT TO authenticated WITH CHECK (student_id = (select auth.uid()));

CREATE TABLE public.listing_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX listing_reports_reporter_created_idx ON public.listing_reports (reporter_id, created_at desc);
CREATE INDEX listing_reports_property_id_idx ON public.listing_reports (property_id);
GRANT SELECT, INSERT ON public.listing_reports TO authenticated;
GRANT ALL ON public.listing_reports TO service_role;
ALTER TABLE public.listing_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can read own listing reports" ON public.listing_reports FOR SELECT TO authenticated USING (reporter_id = (select auth.uid()));
CREATE POLICY "Students can report listings" ON public.listing_reports FOR INSERT TO authenticated WITH CHECK (reporter_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Nestly student'),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), '')
  );
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.properties (slug, title, description, monthly_rent_kes, accommodation_type, city, neighborhood, university, distance_km, availability, available_from, bedrooms, bathrooms, amenities, is_demo, created_at) VALUES
('kilimani-study-studio', 'Kilimani Study Studio', 'A calm, furnished studio designed for focused study and easy city living. The residence includes a shared study lounge, reliable water storage and controlled access.', 28000, 'Studio', 'Nairobi', 'Kilimani', 'University of Nairobi', 4.80, 'available', '2027-01-05', 1, 1, ARRAY['Wi-Fi','Study desk','Backup water','24/7 security','Furnished'], true, now() - interval '1 day'),
('rongai-garden-bedsitter', 'Rongai Garden Bedsitter', 'A practical bedsitter in a landscaped student residence with good transport links, a private kitchenette and dedicated study spaces.', 13500, 'Bedsitter', 'Nairobi', 'Ongata Rongai', 'Multimedia University of Kenya', 2.10, 'available', '2027-01-10', 1, 1, ARRAY['Private kitchenette','Study lounge','Laundry area','Water included','Secure gate'], true, now() - interval '2 days'),
('eldoret-campus-court', 'Eldoret Campus Court', 'A bright one-bedroom home near campus with a quiet courtyard, ample natural light and a layout that balances rest and study.', 16500, 'One-bedroom', 'Eldoret', 'Kesses', 'Moi University', 1.40, 'limited', '2027-02-01', 1, 1, ARRAY['Wi-Fi','Courtyard','Study desk','Backup power','Borehole water'], true, now() - interval '3 days'),
('kisumu-lakeview-room', 'Kisumu Lakeview Room', 'A comfortable private room in a shared student apartment with a furnished lounge, fitted kitchen and easy access to town transport.', 15000, 'Private room', 'Kisumu', 'Milimani', 'Kisumu National Polytechnic', 3.20, 'available', '2027-01-15', 1, 1, ARRAY['Furnished','Shared kitchen','Wi-Fi','Laundry area','Secure parking'], true, now() - interval '4 days'),
('nyali-coastal-bedsitter', 'Nyali Coastal Bedsitter', 'A well-ventilated coastal bedsitter with a private kitchenette, study nook and convenient access to Mombasa’s main transport routes.', 18000, 'Bedsitter', 'Mombasa', 'Nyali', 'Technical University of Mombasa', 8.70, 'available', '2027-01-20', 1, 1, ARRAY['Ceiling fan','Private kitchenette','Wi-Fi','Water included','24/7 security'], true, now() - interval '5 days'),
('thika-study-nest', 'Thika Study Nest', 'An affordable shared student room with a dedicated desk, shared kitchen and a quiet study lounge close to university transport.', 12000, 'Shared room', 'Thika', 'Section 9', 'Mount Kenya University', 1.80, 'available', '2027-01-08', 1, 1, ARRAY['Study desk','Shared kitchen','Wi-Fi','Laundry area','Secure gate'], true, now() - interval '6 days');
