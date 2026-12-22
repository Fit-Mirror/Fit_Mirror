import { useState } from 'react';
import { deviceSession, supabase } from '@/api/supabaseClient';
import { Eye, EyeOff } from 'lucide-react';
import logo from '../../mobile/assets/icon.png';
import sunset from '../../mobile/assets/auth-sunset.jpg';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { createFitMirrorAuth, passwordHint, validSignupPassword, validSignupUsername, validEmailCode } from '@/lib/fitMirrorAuth';

const auth = createFitMirrorAuth(supabase, import.meta.env.VITE_FIT_MIRROR_API_URL, deviceSession);

function RememberDevice({ checked, onChange, disabled }) {
  return <label className="flex min-h-10 items-center gap-2 text-sm text-muted-foreground">
    <input type="checkbox" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} className="size-4 accent-primary" />
    Keep me logged in on this device
  </label>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function validateEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}
function SignUpFlow({ initialEmail, onDone, onSwitchToLogin }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const canSubmit = validateEmail(email) && validSignupUsername(username) && validSignupPassword(password);

  async function submit(event) {
    event.preventDefault();
    if (isLoading || !canSubmit) return;
    setError('');
    setIsLoading(true);
    try {
      await auth.register({ email, password, username });
      onDone(email.trim());
    } catch (err) {
      setError(err.message || 'Could not create your account. Try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <h2 className="font-space text-3xl font-bold tracking-tight sm:text-4xl">Create an account</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Already have an account?{' '}
        <button type="button" disabled={isLoading} onClick={onSwitchToLogin} className="text-accent underline underline-offset-4 disabled:opacity-50">
          Sign in
        </button>
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="signup-username" className="mb-1.5 block">Username</Label>
          <Input id="signup-username" autoComplete="username" placeholder="fit_legend" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={20} required aria-describedby="signup-username-hint" className="h-11 rounded-lg" />
          <p id="signup-username-hint" className="mt-1.5 text-xs text-muted-foreground">3–20 letters, numbers, or underscores.</p>
        </div>
        <div>
          <Label htmlFor="signup-email" className="mb-1.5 block">Email</Label>
          <Input id="signup-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required className="h-11 rounded-lg" />
        </div>
        <div>
          <Label htmlFor="signup-password" className="mb-1.5 block">Password</Label>
          <Input id="signup-password" type="password" autoComplete="new-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required aria-describedby="signup-password-hint" className="h-11 rounded-lg" />
          <p id="signup-password-hint" className="mt-1.5 text-xs text-muted-foreground">{passwordHint}</p>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={isLoading || !canSubmit} className="h-11 w-full">
          {isLoading ? 'Sending…' : 'Send verification code'}
        </Button>
      </form>
    </div>
  );
}

// ── Login form ────────────────────────────────────────────────────────────────
function LoginForm({ initialEmail, onSwitchToSignUp, onVerifyEmail, rememberDevice, onRememberDevice }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      await auth.login(email, password, rememberDevice);
    } catch (err) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <h2 className="font-space text-3xl font-bold tracking-tight sm:text-4xl">Welcome back</h2>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">
        New to Fit Mirror?{' '}
        <button type="button" disabled={isLoading} onClick={() => onSwitchToSignUp(email.trim())} className="text-accent underline underline-offset-4 disabled:opacity-50">
          Create an account
        </button>
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="login-email" className="text-sm mb-1.5 block">Email</Label>
          <Input
            id="login-email"
            autoComplete="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-11 rounded-xl"
          />
        </div>
        <div>
          <Label htmlFor="login-password" className="text-sm mb-1.5 block">Password</Label>
          <div className="relative">
            <Input
              id="login-password"
              autoComplete="current-password"
              type={showPass ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-11 rounded-xl pr-10"
            />
            <button
              type="button"
              aria-label={showPass ? 'Hide password' : 'Show password'}
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <RememberDevice checked={rememberDevice} onChange={onRememberDevice} disabled={isLoading} />
        <Button
          type="submit"
          disabled={isLoading}
          className="w-full h-11 rounded-xl font-semibold"
        >
          {isLoading ? 'Signing in…' : 'Sign In'}
        </Button>
      </form>

      <button
        type="button"
        disabled={isLoading || !validateEmail(email)}
        onClick={() => onVerifyEmail(email.trim())}
        className="mt-4 text-sm font-medium text-accent underline underline-offset-4 disabled:opacity-50"
      >
        Verify an existing signup
      </button>

    </div>
  );
}

function VerifyEmail({ email, onBack, onChangeEmail, rememberDevice, onRememberDevice }) {
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function act(action) {
    if (pending !== null) return;
    setPending(action);
    setError('');
    setNotice('');
    try {
      if (action === 'verify') {
        await auth.verifySignup(email, code, rememberDevice);
      } else {
        await auth.resendSignup(email);
        setCode('');
        setNotice('Check your inbox and spam folder for the latest email.');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <h2 className="font-space text-3xl font-bold tracking-tight sm:text-4xl">Verify your email</h2>
      <p className="mb-6 mt-2 break-words text-sm text-muted-foreground">
        Enter the 6-digit code from the email sent to {email}.
      </p>
      <form onSubmit={(event) => { event.preventDefault(); if (validEmailCode(code)) void act('verify'); }} className="space-y-4">
        <Label htmlFor="signup-code">Verification code</Label>
        <InputOTP
          id="signup-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          value={code}
          onChange={setCode}
          pasteTransformer={(text) => text.replace(/[^0-9]/g, '')}
          maxLength={6}
          disabled={pending !== null}
          autoFocus
        >
          <InputOTPGroup className="grid w-full grid-cols-6 gap-2">
            {Array.from({ length: 6 }, (_, index) => (
              <InputOTPSlot key={index} index={index} className="h-11 w-full rounded-lg border text-base" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
        <RememberDevice checked={rememberDevice} onChange={onRememberDevice} disabled={pending !== null} />
        <Button type="submit" disabled={pending !== null || !validEmailCode(code)} className="w-full h-11">
          {pending === 'verify' ? 'Verifying…' : 'Verify and sign in'}
        </Button>
        <div className="flex items-center justify-between">
          <Button type="button" variant="ghost" disabled={pending !== null} onClick={onChangeEmail}>Change email</Button>
          <Button type="button" variant="link" disabled={pending !== null} onClick={() => void act('resend')}>
            {pending === 'resend' ? 'Sending…' : 'Resend code'}
          </Button>
        </div>
      </form>
      <Button type="button" variant="link" disabled={pending !== null} onClick={onBack} className="px-0">Back to sign in</Button>
    </div>
  );
}

// ── Root component ────────────────────────────────────────────────────────────
export default function Login() {
  const [mode, setMode] = useState('login');
  const [verificationEmail, setVerificationEmail] = useState('');
  const [rememberDevice, setRememberDevice] = useState(false);

  function verifyEmail(email) {
    setVerificationEmail(email);
    setMode('verify');
  }

  function signUp(email) {
    setVerificationEmail(email);
    setMode('signup');
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1240px] items-center px-3 py-3 text-foreground sm:px-6 sm:py-8">
      <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-2xl md:min-h-[680px] md:grid-cols-2">
        <header className="relative isolate flex min-h-[220px] flex-col justify-between overflow-hidden bg-[#683021] p-5 md:p-8">
          <img src={sunset} alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_47%]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#2f151acc,transparent_35%,transparent_56%,#230f1acc)]" />
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-9 w-9 rounded-lg" />
            <h1 className="font-space text-xl font-bold tracking-tight">Fit Mirror</h1>
          </div>
          <p className="font-space text-2xl font-semibold tracking-tight md:max-w-[9ch] md:text-6xl md:leading-none">Find your form.</p>
        </header>
        <div className="flex items-center justify-center p-5 sm:p-10 lg:p-14">
          {mode === 'login' && (
            <LoginForm initialEmail={verificationEmail} onSwitchToSignUp={signUp} onVerifyEmail={verifyEmail}
              rememberDevice={rememberDevice} onRememberDevice={setRememberDevice} />
          )}
          {mode === 'signup' && (
            <SignUpFlow initialEmail={verificationEmail} onDone={verifyEmail} onSwitchToLogin={() => setMode('login')} />
          )}
          {mode === 'verify' && (
            <VerifyEmail
              email={verificationEmail}
              onBack={() => setMode('login')}
              onChangeEmail={() => setMode('signup')}
              rememberDevice={rememberDevice}
              onRememberDevice={setRememberDevice}
            />
          )}
        </div>
      </div>
    </main>
  );
}
