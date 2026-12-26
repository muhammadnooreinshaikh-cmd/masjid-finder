-- Allow authenticated owners to delete only their own masjid listing
ALTER TABLE public.masjids ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can delete their own masjid" ON public.masjids;

CREATE POLICY "Users can delete their own masjid"
ON public.masjids
FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);
