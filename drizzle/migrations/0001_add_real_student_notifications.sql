CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX notifications_student_created_idx ON public.notifications (student_id, created_at desc);
GRANT SELECT, INSERT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can read own notifications" ON public.notifications FOR SELECT TO authenticated USING (student_id = (select auth.uid()));
CREATE POLICY "Students can receive own notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (student_id = (select auth.uid()));
CREATE POLICY "Students can mark own notifications read" ON public.notifications FOR UPDATE TO authenticated USING (student_id = (select auth.uid())) WITH CHECK (student_id = (select auth.uid()));

ALTER TABLE public.properties ALTER COLUMN is_demo SET DEFAULT false;
ALTER TABLE public.properties ALTER COLUMN landlord_display_name SET DEFAULT 'Nestly landlord';

DROP POLICY "Anyone can read published properties" ON public.properties;
CREATE POLICY "Anyone can read published real properties" ON public.properties FOR SELECT TO anon, authenticated USING (is_published = true AND is_demo = false);

DROP POLICY "Anyone can read images for published properties" ON public.property_images;
CREATE POLICY "Anyone can read images for published real properties" ON public.property_images FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.is_published = true AND p.is_demo = false));

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
