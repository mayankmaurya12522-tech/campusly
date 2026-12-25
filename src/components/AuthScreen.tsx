import React, { useEffect, useRef, useState } from 'react';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  sendPasswordResetEmail,
  type ConfirmationResult,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  ShieldCheck,
  Smartphone,
  ArrowRight,
  ChevronLeft,
  Info,
  X,
  RefreshCw,
  Compass,
  Sun,
  Moon,
} from 'lucide-react';
import { auth, googleProvider, firebaseConfig, isFirebaseConfigured } from '../services/firebase';
import {
  COUNTRY_CODES,
  computeCooldownRemaining,
  validatePhoneNumber,
} from '../utils/validation';
import { CAMPUS_HERO_IMG } from '../services/seedData';

interface AuthScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onEnterPreview: () => void;
  onAuthSuccess: (user: FirebaseUser) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

type AuthTab = 'phone' | 'recovery';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  theme,
  onToggleTheme,
  onEnterPreview,
  onAuthSuccess,
  onNotify,
}) => {
  const [tab, setTab] = useState<AuthTab>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [step, setStep] = useState<'enter-phone' | 'verify-otp'>('enter-phone');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerId = 'cc-recaptcha-container';

  useEffect(() => {
    if (!cooldownUntil) return;
    const tick = () => setCooldownLeft(computeCooldownRemaining(cooldownUntil));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  useEffect(() => {
    return () => {
      try {
        recaptchaRef.current?.clear();
      } catch {
        // ignore cleanup errors
      }
      recaptchaRef.current = null;
    };
  }, []);

  const ensureRecaptcha = (): RecaptchaVerifier => {
    if (recaptchaRef.current) return recaptchaRef.current;
    recaptchaRef.current = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: 'invisible',
      callback: () => {},
    });
    return recaptchaRef.current;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const check = validatePhoneNumber(countryCode, phoneInput);
    if (!check.valid) {
      setErrorMsg(check.error || 'Enter a valid mobile number.');
      return;
    }
    if (!isFirebaseConfigured) {
      setErrorMsg('Firebase is not configured yet. Open the Setup Guide below.');
      return;
    }

    setBusy(true);
    try {
      const verifier = ensureRecaptcha();
      const result = await signInWithPhoneNumber(auth, check.e164, verifier);
      setConfirmation(result);
      setStep('verify-otp');
      setCooldownUntil(Date.now() + 60_000);
      onNotify(`Verification code sent to ${check.e164}.`, 'success');
    } catch (err) {
      const errCode = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : String(err);
      if (errCode === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Phone Auth is not enabled yet for this Firebase project. Open Firebase Console → Authentication → Sign-in method → Phone, turn it ON, and save. You can also continue with Google Sign-In or open the Setup Guide.'
        );
      } else if (errCode === 'auth/billing-not-enabled' || msg.includes('billing-not-enabled')) {
        setErrorMsg(
          'Real SMS OTP requires enabling billing (Blaze plan) on your Firebase project. For free testing, add test phone numbers under Firebase Console → Authentication → Sign-in method → Phone → Phone numbers for testing, or use Google Sign-In.'
        );
      } else if (
        errCode === 'auth/invalid-app-credential' ||
        errCode === 'auth/captcha-check-failed' ||
        msg.includes('invalid-app-credential') ||
        msg.includes('captcha')
      ) {
        setErrorMsg(
          `reCAPTCHA verification could not complete on "${window.location.hostname}". Add this host to Authorized Domains in Firebase Console (Authentication → Settings → Authorized domains) or use Google Sign-In.`
        );
      } else if (errCode === 'auth/too-many-requests' || msg.includes('too-many-requests')) {
        setErrorMsg('Too many attempts from this device. Wait a moment before retrying.');
      } else {
        setErrorMsg(`Could not send OTP: ${msg}`);
      }
      try {
        recaptchaRef.current?.clear();
      } catch {
        // ignore
      }
      recaptchaRef.current = null;
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const clean = otpInput.replace(/\D/g, '');
    if (clean.length !== 6) {
      setErrorMsg('Enter the 6-digit verification code sent by SMS.');
      return;
    }
    if (!confirmation) {
      setErrorMsg('No active verification session. Request a new code.');
      setStep('enter-phone');
      return;
    }
    setBusy(true);
    try {
      const cred = await confirmation.confirm(clean);
      onAuthSuccess(cred.user);
      onNotify('Phone number verified. Welcome to CampusConnect!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        msg.includes('invalid-verification-code')
          ? 'Incorrect 6-digit code. Double-check the SMS and try again.'
          : msg.includes('code-expired')
          ? 'This code expired. Request a new OTP.'
          : `Verification failed: ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      onAuthSuccess(result.user);
      onNotify(`Signed in as ${result.user.displayName || result.user.email}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('Sign-in popup was closed before finishing.');
      } else {
        setErrorMsg(`Google Sign-In failed: ${msg}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const email = recoveryEmail.trim();
    if (!email || !email.includes('@')) {
      setErrorMsg('Enter the college or recovery email linked to your account.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email);
      onNotify(`Recovery instructions sent to ${email} if an account exists.`, 'success');
      setRecoveryEmail('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`Recovery request could not be completed: ${msg}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1.08fr_0.92fr] bg-[#F7F8FA] dark:bg-[#0E1117]">
      {/* Left Hero Panel (Desktop) */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#111827] text-white p-12">
        <img
          src={CAMPUS_HERO_IMG}
          alt="University campus courtyard at golden hour"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/92 via-[#0B0F19]/50 to-[#0B0F19]/35" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">CampusConnect</span>
          </div>
          <span className="text-xs font-medium text-white/80">
            Student Communication Network
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl xl:text-5xl font-bold tracking-tight leading-[1.12] text-white mb-5">
            Your College. Your People. One Connection.
          </h1>
          <p className="text-base text-white/82 leading-relaxed mb-8">
            Real-time department groups, private one-to-one messaging, WebRTC audio and video study
            calls, 24-hour campus status updates, and an optional Gemini study assistant built for
            student life.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/75 border-t border-white/15 pt-5">
            <span>Firebase Auth &amp; Firestore</span>
            <span aria-hidden="true">·</span>
            <span>WebRTC Peer Calling</span>
            <span aria-hidden="true">·</span>
            <span>Private Student Profiles</span>
          </div>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex flex-col justify-between min-h-screen px-6 py-8 sm:px-12 lg:px-14 bg-white dark:bg-[#0E1117]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-[#3B4CCA] flex items-center justify-center">
              <Compass className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
              CampusConnect
            </span>
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSetupGuide(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Info className="w-3.5 h-3.5" />
              Setup Guide
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <main className="w-full max-w-md mx-auto py-8">
          <div className="mb-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-2">
              {tab === 'recovery'
                ? 'Recover your account'
                : step === 'verify-otp'
                ? 'Enter verification code'
                : 'Sign in to CampusConnect'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {tab === 'recovery'
                ? 'Enter your linked email to receive account recovery instructions.'
                : step === 'verify-otp'
                ? `We sent a 6-digit SMS code to ${countryCode} ${phoneInput}.`
                : 'Verify with your mobile number via Firebase OTP or sign in with Google.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#161B22] rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('phone');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                tab === 'phone'
                  ? 'bg-white dark:bg-[#1F2631] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Mobile OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('recovery');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                tab === 'recovery'
                  ? 'bg-white dark:bg-[#1F2631] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Account Recovery
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {tab === 'phone' && step === 'enter-phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="phone-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Mobile Number
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-28 px-2.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.iso} {c.code}
                      </option>
                    ))}
                  </select>
                  <input
                    id="phone-input"
                    type="tel"
                    inputMode="numeric"
                    placeholder={countryCode === '+91' ? '98765 43210' : '555 019 9888'}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 font-mono tabular-nums"
                    required
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Protected by Firebase Phone Auth &amp; invisible reCAPTCHA.
                </p>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                {busy ? 'Sending code...' : 'Send Verification OTP'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === 'phone' && step === 'verify-otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label
                  htmlFor="otp-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  6-Digit OTP Code
                </label>
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 text-center text-2xl tracking-[0.45em] font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                {busy ? 'Verifying...' : 'Verify & Continue'}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('enter-phone');
                    setOtpInput('');
                    setErrorMsg('');
                  }}
                  className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Change number
                </button>
                <button
                  type="button"
                  disabled={cooldownLeft > 0 || busy}
                  onClick={handleSendOtp}
                  className="inline-flex items-center gap-1 font-medium text-[#3B4CCA] dark:text-[#6E7FF3] disabled:text-slate-400 tabular-nums"
                >
                  <RefreshCw className="w-3 h-3" />
                  {cooldownLeft > 0 ? `Resend in ${cooldownLeft}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {tab === 'recovery' && (
            <form onSubmit={handleRecovery} className="space-y-4">
              <div>
                <label
                  htmlFor="recovery-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Linked Email Address
                </label>
                <input
                  id="recovery-email"
                  type="email"
                  placeholder="you@college.edu.in"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                {busy ? 'Sending...' : 'Send Recovery Link'}
              </button>
            </form>
          )}

          {/* Divider */}
          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            <span>or</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#1C2128] text-slate-800 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={onEnterPreview}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-[#161B22] hover:bg-slate-200/80 dark:hover:bg-[#1F2631] text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors"
            >
              Explore Preview Workspace (Local Sandbox)
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center">
            Preview Workspace runs locally in your browser so you can test messaging, groups, calls,
            status, campus posts, and AI tools without simulating OTP verification.
          </p>

          <div id={recaptchaContainerId} />
        </main>

        <footer className="text-xs text-slate-400 flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <span>CampusConnect</span>
          <span>Project: {firebaseConfig.projectId}</span>
        </footer>
      </div>

      {/* Firebase Setup Guide Modal */}
      {showSetupGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Firebase setup guide"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="animate-cc-in w-full max-w-lg rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Firebase Phone OTP &amp; Setup Guide
              </h3>
              <button
                type="button"
                onClick={() => setShowSetupGuide(false)}
                aria-label="Close setup guide"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                Google Sign-In and Cloud Firestore are already connected to project{' '}
                <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  {firebaseConfig.projectId}
                </span>
                .
              </p>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  Open{' '}
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#3B4CCA] dark:text-[#6E7FF3] underline"
                  >
                    Firebase Console → Authentication → Sign-in method
                  </a>
                  , click <strong>Phone</strong>, toggle <strong>Enable</strong>, and press{' '}
                  <strong>Save</strong>.
                </li>
                <li>
                  For free testing without SMS charges, expand{' '}
                  <strong>Phone numbers for testing</strong> on the same page and add a number (for
                  example <span className="font-mono">+91 98765 43210</span> with a 6-digit test
                  code like <span className="font-mono">123456</span>). Real SMS delivery to live
                  numbers requires the Firebase Blaze plan.
                </li>
                <li>
                  Under{' '}
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#3B4CCA] dark:text-[#6E7FF3] underline"
                  >
                    Authentication → Settings → Authorized domains
                  </a>
                  , add <span className="font-mono text-xs">{window.location.hostname}</span> so
                  reCAPTCHA verification succeeds.
                </li>
                <li>
                  To enable push notifications on web, add your Web Push VAPID key as{' '}
                  <span className="font-mono text-xs">VITE_FIREBASE_VAPID_KEY</span>.
                </li>
                <li>
                  For WebRTC calls across strict campus NATs, configure TURN server variables in{' '}
                  <span className="font-mono text-xs">.env</span>.
                </li>
              </ol>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSetupGuide(false)}
                className="px-4 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
