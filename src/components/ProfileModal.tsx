import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Calendar, Loader2, LogOut, Mail, Phone, ShieldCheck, X } from 'lucide-react';
import {
  buildProfileFromAuth,
  isSafeHttpsUrl,
  updateUserDigitalIdentity,
  type UserProfileRecord,
} from '../services/authService';

interface ProfileModalProps {
  user: User;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => Promise<void>;
  onProfileUpdated: (profile: UserProfileRecord) => void;
}

function getInitials(profile: UserProfileRecord): string {
  const source = (profile.displayName || profile.email || profile.phoneNumber || 'S').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.replace(/^\+/, '').slice(0, 2).toUpperCase() || 'SW';
}

function formatDate(value: string | null): string {
  if (!value) return 'Not available';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ProfileModal({
  user,
  isOpen,
  onClose,
  onLogout,
  onProfileUpdated,
}: ProfileModalProps) {
  const [profile, setProfile] = useState<UserProfileRecord>(() => buildProfileFromAuth(user));
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [photoURL, setPhotoURL] = useState(profile.photoURL ?? '');
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const fresh = buildProfileFromAuth(user);
    setProfile(fresh);
    setDisplayName(fresh.displayName);
    setPhotoURL(fresh.photoURL ?? '');
    setErrorMsg(null);
    setSuccessMsg(null);
    setSyncNote(null);
    setImgFailed(false);
  }, [user, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSyncNote(null);

    if (!displayName.trim()) {
      setErrorMsg('Please enter a display name.');
      return;
    }
    if (photoURL.trim() && !isSafeHttpsUrl(photoURL.trim())) {
      setErrorMsg('Profile picture URL must start with https://');
      return;
    }

    setSaving(true);
    try {
      const result = await updateUserDigitalIdentity(user, displayName, photoURL);
      setProfile(result.profile);
      setDisplayName(result.profile.displayName);
      setPhotoURL(result.profile.photoURL ?? '');
      setImgFailed(false);
      onProfileUpdated(result.profile);
      setSuccessMsg('Your SWEPT digital identity has been updated.');
      if (!result.firestoreSynced && result.note) {
        setSyncNote(result.note);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to update your profile right now.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoutClick() {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  }

  const safePhoto = profile.photoURL && isSafeHttpsUrl(profile.photoURL) && !imgFailed
    ? profile.photoURL
    : null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card card">
        <div className="modal-header">
          <div>
            <div className="section-kicker" style={{ marginBottom: '0.25rem' }}>
              Digital Identity
            </div>
            <h2 id="profile-modal-title" style={{ fontSize: '1.38rem', margin: 0 }}>
              Member Profile
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close profile dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="profile-summary">
          {safePhoto ? (
            <img
              src={safePhoto}
              alt={profile.displayName || 'User avatar'}
              className="profile-avatar-lg"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="profile-avatar-lg profile-avatar-fallback" aria-hidden="true">
              {getInitials(profile)}
            </div>
          )}

          <div className="profile-summary-text">
            <h3 style={{ margin: '0 0 0.25rem' }}>
              {profile.displayName || 'SWEPT Member'}
            </h3>
            <div className="profile-badges">
              {profile.authMethods.map((method) => (
                <span key={method} className="tag tag-ok">
                  <ShieldCheck size={11} style={{ display: 'inline', marginRight: '0.3rem' }} />
                  {method}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="profile-meta-grid">
          {profile.email && (
            <div className="profile-meta-item">
              <span className="meta-label">
                <Mail size={12} aria-hidden="true" /> Email Address
              </span>
              <span className="profile-meta-value">{profile.email}</span>
            </div>
          )}
          {profile.phoneNumber && (
            <div className="profile-meta-item">
              <span className="meta-label">
                <Phone size={12} aria-hidden="true" /> Phone Number
              </span>
              <span className="profile-meta-value">{profile.phoneNumber}</span>
            </div>
          )}
          <div className="profile-meta-item">
            <span className="meta-label">
              <Calendar size={12} aria-hidden="true" /> Account Created
            </span>
            <span className="profile-meta-value">{formatDate(profile.createdAt)}</span>
          </div>
          <div className="profile-meta-item">
            <span className="meta-label">
              <Calendar size={12} aria-hidden="true" /> Last Sign-In
            </span>
            <span className="profile-meta-value">{formatDate(profile.lastSignInAt)}</span>
          </div>
        </div>

        <form className="form-grid profile-edit-form" onSubmit={handleSave}>
          <div className="field">
            <label htmlFor="profile-display-name">Display Name</label>
            <input
              id="profile-display-name"
              type="text"
              className="input"
              maxLength={80}
              placeholder="Your display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={saving}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="profile-photo-url">Profile Picture URL (optional, https://)</label>
            <input
              id="profile-photo-url"
              type="url"
              className="input"
              maxLength={500}
              placeholder="https://example.com/photo.jpg"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              disabled={saving}
            />
          </div>

          {errorMsg && (
            <div className="feedback bad" role="alert" style={{ marginTop: 0 }}>
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="feedback ok" role="status" style={{ marginTop: 0 }}>
              {successMsg}
              {syncNote && <div style={{ marginTop: '0.35rem', fontSize: '0.82rem' }}>{syncNote}</div>}
            </div>
          )}

          <div className="profile-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={15} className="auth-spinner" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                'Save Profile Changes'
              )}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm profile-logout-btn"
              onClick={handleLogoutClick}
              disabled={loggingOut}
            >
              {loggingOut ? (
                <>
                  <Loader2 size={15} className="auth-spinner" aria-hidden="true" />
                  Logging out…
                </>
              ) : (
                <>
                  <LogOut size={15} aria-hidden="true" />
                  Log Out
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
