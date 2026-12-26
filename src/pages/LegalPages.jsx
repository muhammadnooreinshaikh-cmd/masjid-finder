import React from 'react';
import { ArrowLeft } from 'lucide-react';

const SITE_NAME = 'Masjid Dekho';
const CONTACT_EMAIL = 'onestopcsccentre@gmail.com';
const LAST_UPDATED = 'December 26, 2026';

export function LegalPageView({ page, onBack }) {
  return (
    <section className="content-section" style={{ maxWidth: 820, margin: '0 auto' }}>
      <button
        type="button"
        className="btn-outline"
        onClick={onBack}
        style={{ marginBottom: 20, display: 'inline-flex', alignItems: 'center', gap: 6 }}
      >
        <ArrowLeft size={15} /> Back to {SITE_NAME}
      </button>

      <div className="detail-panel" style={{ padding: 28, lineHeight: 1.7 }}>
        {page === 'about' && (
          <article>
            <div className="eyebrow">ABOUT US</div>
            <h2>About {SITE_NAME}</h2>
            <p>
              <strong>{SITE_NAME}</strong> is a community-focused directory designed to help visitors
              discover nearby masjids, view the 5 daily namaz timings (Fajar, Zohar, Asar, Magrib, Isha),
              and get one-tap Google Maps directions.
            </p>
            <p>
              Masjid committees and trustees can register their masjid, update daily prayer schedules,
              or permanently delete their own masjid data anytime from their account dashboard.
            </p>
            <p>
              For removal requests or corrections, email us at{' '}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
          </article>
        )}

        {page === 'contact' && (
          <article>
            <div className="eyebrow">CONTACT US</div>
            <h2>Contact {SITE_NAME}</h2>
            <p>
              Have questions, listing corrections, data deletion requests, or feedback? We are happy to help.
            </p>
            <ul>
              <li>
                <strong>Email:</strong>{' '}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </li>
              <li>
                <strong>Tip:</strong> When requesting a listing update or removal, please include the
                Masjid Name, Area, and City.
              </li>
            </ul>
          </article>
        )}

        {page === 'privacy' && (
          <article>
            <div className="eyebrow">LEGAL</div>
            <h2>Privacy Policy</h2>
            <p><em>Last updated: {LAST_UPDATED}</em></p>
            <p>
              {SITE_NAME} collects only the account email, masjid listing details, and optional GPS
              coordinates needed to operate the directory and authenticate listing owners.
            </p>
            <h3>Data Deletion</h3>
            <p>
              Authenticated owners can permanently delete their masjid listings using the{' '}
              <strong>Delete Masjid</strong> option in their dashboard or on their masjid card. You may
              also request data removal by emailing{' '}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
            <h3>Advertising &amp; Cookies</h3>
            <p>
              Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior
              visits to {SITE_NAME} or other websites. You may opt out of personalized advertising by
              visiting Google Ads Settings.
            </p>
          </article>
        )}

        {page === 'disclaimer' && (
          <article>
            <div className="eyebrow">LEGAL</div>
            <h2>Disclaimer</h2>
            <p><em>Last updated: {LAST_UPDATED}</em></p>
            <p>
              Information on {SITE_NAME}—including addresses, GPS pins, and namaz timings—is provided for
              general informational purposes only. Because timings are submitted and maintained by local
              contributors, always verify prayer times directly with the local masjid committee.
            </p>
          </article>
        )}

        {page === 'terms' && (
          <article>
            <div className="eyebrow">LEGAL</div>
            <h2>Terms &amp; Conditions</h2>
            <p><em>Last updated: {LAST_UPDATED}</em></p>
            <p>
              By using {SITE_NAME}, you agree to submit accurate, lawful information and not to upload
              misleading, abusive, or infringing content. We reserve the right to edit or remove listings
              that violate community standards.
            </p>
          </article>
        )}

        {page === 'cookies' && (
          <article>
            <div className="eyebrow">LEGAL</div>
            <h2>Cookie Policy</h2>
            <p><em>Last updated: {LAST_UPDATED}</em></p>
            <p>
              {SITE_NAME} uses essential browser storage for authentication sessions and Demo Mode data,
              and may use advertising cookies (such as Google AdSense cookies) to measure ad performance
              and personalize ads where permitted by law.
            </p>
          </article>
        )}
      </div>
    </section>
  );
}
