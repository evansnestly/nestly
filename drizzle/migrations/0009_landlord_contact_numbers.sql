CREATE TABLE public.landlord_contacts (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  contact_phone text CHECK (contact_phone IS NULL OR contact_phone ~ '^\+[0-9]{9,15}$'),
  whatsapp_number text CHECK (whatsapp_number IS NULL OR whatsapp_number ~ '^\+[0-9]{9,15}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS properties_owner_id_idx ON public.properties (owner_id);
GRANT SELECT ON public.landlord_contacts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.landlord_contacts TO authenticated;
GRANT ALL ON public.landlord_contacts TO service_role;
ALTER TABLE public.landlord_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY landlord_contacts_public ON public.landlord_contacts FOR SELECT TO anon
USING (user_id IN (SELECT p.owner_id FROM public.properties p
  WHERE p.is_published AND NOT p.is_demo AND p.moderation_status = 'approved'));

CREATE POLICY landlord_contacts_read ON public.landlord_contacts FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR user_id IN (SELECT p.owner_id FROM public.properties p
    WHERE p.is_published AND NOT p.is_demo AND p.moderation_status = 'approved')
);

CREATE POLICY landlord_contacts_add ON public.landlord_contacts FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND ((SELECT public.has_role((SELECT auth.uid()), 'landlord'))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
);

CREATE POLICY landlord_contacts_edit ON public.landlord_contacts FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND ((SELECT public.has_role((SELECT auth.uid()), 'landlord'))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
);

CREATE POLICY landlord_contacts_remove ON public.landlord_contacts FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()));