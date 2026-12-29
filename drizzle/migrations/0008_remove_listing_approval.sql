ALTER TABLE public.properties ALTER COLUMN moderation_status SET DEFAULT 'approved';
ALTER TABLE public.properties ALTER COLUMN is_published SET DEFAULT true;
UPDATE public.properties SET moderation_status = 'approved', is_published = true WHERE moderation_status = 'pending' AND NOT is_demo;

DROP POLICY properties_add ON public.properties;
CREATE POLICY properties_add ON public.properties FOR INSERT TO authenticated
WITH CHECK ((owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)) AND NOT is_demo)
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

DROP POLICY properties_edit ON public.properties;
CREATE POLICY properties_edit ON public.properties FOR UPDATE TO authenticated
USING ((owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
WITH CHECK ((owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)) AND NOT is_demo)
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

DROP POLICY images_add ON public.property_images;
CREATE POLICY images_add ON public.property_images FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_images.property_id
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))));

DROP POLICY images_edit ON public.property_images;
CREATE POLICY images_edit ON public.property_images FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_images.property_id
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))))
WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_images.property_id
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))));

DROP POLICY images_remove ON public.property_images;
CREATE POLICY images_remove ON public.property_images FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_images.property_id
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))));

DROP POLICY photo_owner_add ON storage.objects;
CREATE POLICY photo_owner_add ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'property-photos' AND EXISTS (SELECT 1 FROM public.properties p
  WHERE p.id::text = (storage.foldername(name))[2] AND p.owner_id::text = (storage.foldername(name))[1]
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))));

DROP POLICY photo_owner_edit ON storage.objects;
CREATE POLICY photo_owner_edit ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'property-photos' AND EXISTS (SELECT 1 FROM public.properties p
  WHERE p.id::text = (storage.foldername(name))[2]
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))))
WITH CHECK (bucket_id = 'property-photos' AND EXISTS (SELECT 1 FROM public.properties p
  WHERE p.id::text = (storage.foldername(name))[2] AND p.owner_id::text = (storage.foldername(name))[1]
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))));

DROP POLICY photo_owner_remove ON storage.objects;
CREATE POLICY photo_owner_remove ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'property-photos' AND EXISTS (SELECT 1 FROM public.properties p
  WHERE p.id::text = (storage.foldername(name))[2]
  AND ((p.owner_id = (SELECT auth.uid()) AND (SELECT public.has_role((SELECT auth.uid()), 'landlord'::public.app_role)))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))));