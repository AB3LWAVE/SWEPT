import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { Loader2, Phone, ShieldCheck, ArrowLeft, RefreshCw, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { ASSETS } from '../data/clubData';
import { formatAuthError, syncUserProfileToFirestore } from '../services/authService';

interface AuthPageProps {
  initialNotice?: string | null;
  onAuthenticated: (user: User, isNewNotice?: string) => void;
  onClose?: () => void;
}

type AuthTab = 'google' | 'phone';

const COUNTRY_CODES = [
  { code: '+251', label: 'Ethiopia (+251)' },
  { code: '+254', label: 'Kenya (+254)' },
  { code: '+256', label: 'Uganda (+256)' },
  { code: '+249', label: 'Sudan (+249)' },
  { code: '+253', label: 'Djibouti (+253)' },
  { code: '+252', label: 'Somalia (+252)' },
  { code: '+27', label: 'South Africa (+27)' },
  { code: '+1', label: 'USA / Canada (+1)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+49', label: 'Germany (+49)' },
  { code: '+33', label: 'France (+33)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+91', label: 'India (+91)' },
  { code: '+86', label: 'China (+86)' },
] as const;

const E164_REGEX = /^\+[1-9]\d{6,14}$/;
const RESEND_SECONDS = 60;

function formatPhoneToE164(countryCode: string, localInput: string): string {
  const cleaned = localInput.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+')) {
    return cleaned;
  }
  const withoutLeadingZero = cleaned.replace(/^0+/, '');
  return `${countryCode}${withoutLeadingZero}`;
}

export default function AuthPage({ initialNotice, onAuthenticated, onClose }: AuthPageProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>('google');
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingSms, setLoadingSms] = useState(false);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialNotice ?? null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Phone verification state
  const [countryCode, setCountryCode] = useState('+251');
  const [localPhone, setLocalPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [sentToNumber, setSentToNumber] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [recaptchaReady, setRecaptchaReady] = useState(false);
  const [recaptchaError, setRecaptchaError] = useState<string | null>(null);
  const [recaptchaResetKey, setRecaptchaResetKey] = useState(0);

  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (initialNotice) {
      setErrorMsg(initialNotice);
    }
  }, [initialNotice]);

  // Countdown timer for resending SMS codes
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  function clearRecaptchaVerifier() {
    if (verifierRef.current) {
      try {
        verifierRef.current.clear();
      } catch {
        // Ignore cleanup errors from detached widgets
      }
      verifierRef.current = null;
    }
    if (recaptchaContainerRef.current) {
      recaptchaContainerRef.current.innerHTML = '';
    }
    setRecaptchaReady(false);
  }

  // Initialize reCAPTCHA when Phone tab is active on step 1
  useEffect(() => {
    if (activeTab !== 'phone' || confirmationResult) {
      clearRecaptchaVerifier();
      return;
    }

    const container = recaptchaContainerRef.current;
    if (!container) return;

    let cancelled = false;
    setRecaptchaError(null);
    clearRecaptchaVerifier();

    // Ensure a dedicated child node exists so Firebase can safely manage it
    const widgetNode = document.createElement('div');
    container.appendChild(widgetNode);

    try {
      const verifier = new RecaptchaVerifier(auth, widgetNode, {
        size: 'normal',
        theme: 'dark',
        callback: () => {
          if (!cancelled) {
            setRecaptchaReady(true);
            setRecaptchaError(null);
          }
        },
        'expired-callback': () => {
          if (!cancelled) {
            setRecaptchaReady(false);
            setErrorMsg('reCAPTCHA expired. Please complete the verification check again.');
          }
        },
      });
      verifierRef.current = verifier;
      verifier.render().catch((err) => {
        if (!cancelled) {
          setRecaptchaReady(false);
          setRecaptchaError(formatAuthError(err));
        }
      });
    } catch (err) {
      if (!cancelled) {
        setRecaptchaReady(false);
        setRecaptchaError(formatAuthError(err));
      }
    }

    return () => {
      cancelled = true;
      clearRecaptchaVerifier();
    };
  }, [activeTab, confirmationResult, recaptchaResetKey]);

  // Ensure verifier is cleared on unmount
  useEffect(() => {
    return () => clearRecaptchaVerifier();
  }, []);

  // Close optional modal on Escape key
  useEffect(() => {
    if (!onClose) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoadingGoogle(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      await syncUserProfileToFirestore(credential.user);
      setSuccessMsg('Signed in successfully. Redirecting to SWEPT...');
      onAuthenticated(credential.user);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoadingGoogle(false);
    }
  }

  async function sendSmsCode(e?: FormEvent) {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const e164 = formatPhoneToE164(countryCode, localPhone);
    if (!E164_REGEX.test(e164)) {
      setErrorMsg(
        'Please enter a valid phone number (for Ethiopia, select +251 and enter e.g. 912 345 678).'
      );
      return;
    }

    if (!verifierRef.current || !recaptchaReady) {
      setErrorMsg('Please complete the reCAPTCHA check before requesting your SMS code.');
      return;
    }

    setLoadingSms(true);
    try {
      const result = await signInWithPhoneNumber(auth, e164, verifierRef.current);
      setConfirmationResult(result);
      setSentToNumber(e164);
      setOtpCode('');
      setResendCooldown(RESEND_SECONDS);
      setSuccessMsg(`A 6-digit verification code has been sent to ${e164}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
      // Reset reCAPTCHA so user can retry cleanly
      setRecaptchaResetKey((k) => k + 1);
    } finally {
      setLoadingSms(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (!confirmationResult) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanCode = otpCode.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter the full 6-digit verification code sent via SMS.');
      return;
    }

    setLoadingVerify(true);
    try {
      const credential = await confirmationResult.confirm(cleanCode);
      await syncUserProfileToFirestore(credential.user);
      setSuccessMsg('Phone number verified. Redirecting to SWEPT...');
      onAuthenticated(credential.user);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(formatAuthError(err));
      if (code === 'auth/code-expired' || code === 'auth/session-expired') {
        setConfirmationResult(null);
        setOtpCode('');
        setRecaptchaResetKey((k) => k + 1);
      }
    } finally {
      setLoadingVerify(false);
    }
  }

  function handleResetToPhoneEntry() {
    setConfirmationResult(null);
    setOtpCode('');
    setErrorMsg(null);
    setSuccessMsg(null);
    setRecaptchaResetKey((k) => k + 1);
  }

  function handleSwitchTab(tab: AuthTab) {
    setActiveTab(tab);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (tab === 'google') {
      setConfirmationResult(null);
    }
  }

  const cardContent = (
    <div className={`auth-card card${onClose ? ' auth-card-modal' : ''}`}>
      {onClose && (
        <button
          type="button"
          className="modal-close-btn auth-modal-close"
          aria-label="Close sign-in dialog"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
      <div className="auth-brand-row">
        <div className="brand-logos">
          <img src={ASSETS.sweptLogo} alt="SWEPT Logo" className="auth-swept-logo" />
          <span className="brand-divider" aria-hidden="true" />
          <img src={ASSETS.kshsLogo} alt="Kallamino Special High School Logo" className="auth-kshs-logo" />
        </div>
        <div className="hero-eyebrow" style={{ marginBottom: '0.35rem', marginTop: '0.9rem' }}>
          Kallamino Special High School • Student-Led Tech Club
        </div>
        <h1 className="auth-title">Member Access &amp; Digital Identity</h1>
        <p className="auth-subtitle">
          Optional sign-in to manage your SWEPT member profile. You can browse the entire website
          without an account.
        </p>
      </div>

          <div className="area-tabs auth-tabs" role="tablist" aria-label="Authentication methods">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'google'}
              className={`area-tab${activeTab === 'google' ? ' active' : ''}`}
              onClick={() => handleSwitchTab('google')}
              disabled={loadingGoogle || loadingSms || loadingVerify}
            >
              Google Sign-In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'phone'}
              className={`area-tab${activeTab === 'phone' ? ' active' : ''}`}
              onClick={() => handleSwitchTab('phone')}
              disabled={loadingGoogle || loadingSms || loadingVerify}
            >
              Phone (SMS)
            </button>
          </div>

          {errorMsg && (
            <div className="feedback bad auth-feedback" role="alert">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="feedback ok auth-feedback" role="status">
              {successMsg}
            </div>
          )}

          {activeTab === 'google' ? (
            <div className="area-panel auth-panel">
              <p className="auth-helper">
                Continue securely with your Google account. We only use your basic profile
                information (display name, email address, and profile photo) for your SWEPT digital
                identity.
              </p>
              <button
                type="button"
                className="btn btn-primary auth-full-btn"
                onClick={handleGoogleSignIn}
                disabled={loadingGoogle}
                id="google-signin-btn"
              >
                {loadingGoogle ? (
                  <>
                    <Loader2 size={18} className="auth-spinner" aria-hidden="true" />
                    Signing in with Google…
                  </>
                ) : (
                  <>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      style={{ flexShrink: 0 }}
                    >
                      <path
                        fill="#061221"
                        d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.94 2.29-2 2.99v2.48h3.24c1.9-1.75 2.99-4.33 2.99-7.38 0-.69-.06-1.36-.32-1.01z"
                      />
                      <path
                        fill="#061221"
                        opacity="0.82"
                        d="M12.17 22c2.7 0 4.96-.89 6.61-2.51l-3.24-2.48c-.9.6-2.05.96-3.37.96-2.59 0-4.79-1.75-5.57-4.1H3.25v2.56A9.99 9.99 0 0 0 12.17 22z"
                      />
                      <path
                        fill="#061221"
                        opacity="0.68"
                        d="M6.6 13.87a5.97 5.97 0 0 1 0-3.74V7.57H3.25a9.99 9.99 0 0 0 0 8.86l3.35-2.56z"
                      />
                      <path
                        fill="#061221"
                        opacity="0.92"
                        d="M12.17 6.03c1.47 0 2.79.51 3.83 1.5l2.87-2.87C17.12 2.99 14.87 2 12.17 2A9.99 9.99 0 0 0 3.25 7.57l3.35 2.56c.78-2.35 2.98-4.1 5.57-4.1z"
                      />
                    </svg>
                    Continue with Google
                  </>
                )}
              </button>
              <div className="auth-divider">
                <span>or</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary auth-full-btn"
                onClick={() => handleSwitchTab('phone')}
                disabled={loadingGoogle}
              >
                <Phone size={16} aria-hidden="true" />
                Use Phone Number (SMS Code)
              </button>
            </div>
          ) : !confirmationResult ? (
            <form className="area-panel form-grid auth-panel" onSubmit={sendSmsCode}>
              <p className="auth-helper">
                Enter your phone number to receive a one-time 6-digit SMS verification code.
              </p>

              <div className="field">
                <label htmlFor="auth-country-code">Country Code</label>
                <select
                  id="auth-country-code"
                  className="select"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  disabled={loadingSms}
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="auth-phone-number">Phone Number</label>
                <div className="auth-phone-row">
                  <span className="auth-dial-badge" aria-hidden="true">
                    {countryCode}
                  </span>
                  <input
                    id="auth-phone-number"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    className="input"
                    placeholder={countryCode === '+251' ? '912 345 678' : 'Phone number'}
                    value={localPhone}
                    onChange={(e) => setLocalPhone(e.target.value)}
                    disabled={loadingSms}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Security Verification (reCAPTCHA)</label>
                <div className="auth-recaptcha-wrap">
                  <div ref={recaptchaContainerRef} id="swept-recaptcha-container" />
                </div>
                {recaptchaError && (
                  <p className="auth-field-error">
                    {recaptchaError}{' '}
                    <button
                      type="button"
                      className="auth-inline-link"
                      onClick={() => setRecaptchaResetKey((k) => k + 1)}
                    >
                      Retry check
                    </button>
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-full-btn"
                disabled={loadingSms || !recaptchaReady}
                id="send-sms-btn"
              >
                {loadingSms ? (
                  <>
                    <Loader2 size={18} className="auth-spinner" aria-hidden="true" />
                    Sending SMS Code…
                  </>
                ) : (
                  <>
                    <Phone size={16} aria-hidden="true" />
                    Send Verification Code
                  </>
                )}
              </button>
            </form>
          ) : (
            <form className="area-panel form-grid auth-panel" onSubmit={handleVerifyOtp}>
              <p className="auth-helper">
                Enter the 6-digit code sent to <strong>{sentToNumber}</strong>.
              </p>

              <div className="field">
                <label htmlFor="auth-otp-code">6-Digit Verification Code</label>
                <input
                  id="auth-otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="input auth-otp-input"
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  disabled={loadingVerify}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-full-btn"
                disabled={loadingVerify || otpCode.length !== 6}
                id="verify-otp-btn"
              >
                {loadingVerify ? (
                  <>
                    <Loader2 size={18} className="auth-spinner" aria-hidden="true" />
                    Verifying Code…
                  </>
                ) : (
                  'Verify & Enter SWEPT'
                )}
              </button>

              <div className="auth-otp-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResetToPhoneEntry}
                  disabled={loadingVerify}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Change Number / Resend
                </button>
                <span className="auth-cooldown-text">
                  <RefreshCw size={12} aria-hidden="true" />
                  {resendCooldown > 0
                    ? `Resend available in ${resendCooldown}s`
                    : 'You can request a new code'}
                </span>
              </div>
            </form>
          )}

          <div className="auth-footer-note">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>
              Optional sign-in powered by Firebase Authentication. Your session stays active across
              visits until you log out.
            </span>
          </div>
          {onClose && (
            <div style={{ textAlign: 'center', marginTop: '0.9rem' }}>
              <button type="button" className="auth-inline-link" onClick={onClose}>
                Continue browsing without signing in
              </button>
            </div>
          )}
        </div>
  );

  if (onClose) {
    return (
      <div
        className="modal-backdrop auth-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="SWEPT sign in"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {cardContent}
      </div>
    );
  }

  return (
    <div className="auth-screen">
      <div className="container auth-container">{cardContent}</div>
    </div>
  );
}
