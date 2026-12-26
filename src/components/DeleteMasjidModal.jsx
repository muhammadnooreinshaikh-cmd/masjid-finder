import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

export default function DeleteMasjidModal({ masjid, user, onClose, onDeleted }) {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!masjid) return null;

  const isOwner = user && masjid.owner_id === user.id;
  const canConfirm = confirmText.trim().toLowerCase() === (masjid.name || '').trim().toLowerCase();

  async function handleDelete(e) {
    e.preventDefault();
    setError('');

    if (!isOwner) {
      setError('You can only delete a masjid listing that you own.');
      return;
    }
    if (!canConfirm) {
      setError('Please type the exact masjid name to confirm deletion.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        const { error: deleteError } = await supabase.rpc('delete_my_account');

        if (deleteError) {
          setError(deleteError.message || 'Failed to delete masjid and account.');
          setLoading(false);
          return;
        }

        // Automatically sign out after deleting the masjid and auth account
        await supabase.auth.signOut();
      }
      onDeleted?.(masjid.id);
      setConfirmText('');
      onClose?.();
    } catch (err) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="delete-masjid-title">
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3 id="delete-masjid-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#b91c1c' }}>
            <Trash2 size={18} /> Delete Masjid Listing
          </h3>
          <button className="close-btn" onClick={onClose} type="button"><X size={18} /></button>
        </div>

        <p style={{ marginBottom: 14, color: '#475569', fontSize: 14, lineHeight: 1.5 }}>
          This permanently removes <strong>{masjid.name}</strong>, its namaz timings, and your login account from{' '}
          <strong>Masjid Dekho</strong>. This action cannot be undone.
        </p>

        {!isOwner ? (
          <div>
            <div className="alert error">
              Please sign in with the account that created this masjid to delete it, or email{' '}
              <a href="mailto:onestopcsccentre@gmail.com">onestopcsccentre@gmail.com</a> for removal.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="button" className="btn-outline" onClick={onClose}>Close</button>
            </div>
          </div>
        ) : (
          <form className="form-grid" onSubmit={handleDelete}>
            {error && <div className="alert error">{error}</div>}
            <div className="field">
              <label htmlFor="confirm-masjid-name">
                Type <strong>{masjid.name}</strong> to confirm deletion:
              </label>
              <input
                id="confirm-masjid-name"
                type="text"
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                placeholder={masjid.name}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="btn-outline" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canConfirm || loading}
                style={{
                  background: !canConfirm || loading ? '#fca5a5' : '#dc2626',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 16px',
                  borderRadius: 10,
                  fontWeight: 600,
                  cursor: !canConfirm || loading ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Trash2 size={15} /> {loading ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
