# Masjid Dekho — Complete Publish-Ready Version

## What's Included
- **Full Rebrand:** Changed from Masjid Finder to **Masjid Dekho**
- **Delete Masjid Feature:**
  - Delete button added inside both the Masjid Detail Panel (for the owner) and the **My Masjid** Owner Dashboard modal
  - Confirmation modal (`src/components/DeleteMasjidModal.jsx`) verifying `owner_id`
  - Works in both **Live Supabase Mode** and **Demo Mode** (`localStorage`)
  - SQL RLS policy (`supabase/delete_policy.sql`) using `auth.uid() = owner_id`
- **All Original Features Preserved:**
  - Guest search by masjid name, area, or city
  - "Use My Location" GPS distance sorting
  - 5 daily namaz timings (Fajar, Zohar, Asar, Magrib, Isha)
  - One-tap Google Maps directions
  - Owner signup, login, edit timings, and email password reset flow
- **AdSense-Required Pages (`src/pages/LegalPages.jsx`):**
  - About Us, Contact Us, Privacy Policy, Disclaimer, Terms & Conditions, and Cookie Policy
  - Accessible from both the header/footer on every view
- **SEO & AdSense Files:**
  - `public/sitemap.xml` and `public/ads.txt` template

## Setup & Deploy
1. Extract this ZIP and copy your existing `src/lib/supabase.js`, `src/main.jsx`, and `src/styles.css` into `src/` (if not already present).
2. In your **Supabase SQL Editor**, run `supabase/delete_policy.sql` to allow owners to delete their own masjid.
3. Replace `https://YOUR-DOMAIN.com` in `public/sitemap.xml` with your live domain.
4. Run `npm install && npm run dev` to test locally, then push the **unzipped** files to GitHub.
