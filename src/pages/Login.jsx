import { useState } from 'react';
import { supabase } from '@/api/supabaseClient';
import { Eye, EyeOff } from 'lucide-react';
import logo from '../../mobile/assets/icon.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { createFitMirrorAuth, passwordHint, validSignupPassword, validSignupUsername, validEmailCode } from '@/lib/fitMirrorAuth';

const auth = createFitMirrorAuth(supabase, import.meta.env.VITE_FIT_MIRROR_API_URL);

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
      <h2 className="font-space font-bold text-2xl mb-1">Create your account</h2>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="signup-username" className="mb-1.5 block">Username</Label>
          <Input id="signup-username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={20} required aria-describedby="signup-username-hint" />
          <p id="signup-username-hint" className="mt-1.5 text-xs text-muted-foreground">3–20 letters, numbers, or underscores.</p>
        </div>
        <div>
          <Label htmlFor="signup-email" className="mb-1.5 block">Email</Label>
          <Input id="signup-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </div>
        <div>
          <Label htmlFor="signup-password" className="mb-1.5 block">Password</Label>
          <Input id="signup-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required aria-describedby="signup-password-hint" />
          <p id="signup-password-hint" className="mt-1.5 text-xs text-muted-foreground">{passwordHint}</p>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={isLoading || !canSubmit} className="h-11 w-full">
          {isLoading ? 'Sending…' : 'Send verification code'}
        </Button>
      </form>
      <Button type="button" variant="link" disabled={isLoading} onClick={onSwitchToLogin} className="mt-3 px-0">
        Back to sign in
      </Button>
    </div>
  );
}

// ── Login form ────────────────────────────────────────────────────────────────
function LoginForm({ initialEmail, onSwitchToSignUp, onVerifyEmail }) {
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
      await auth.login(email, password);
    } catch (err) {
      setError(err.message || 'Could not sign in.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <h2 className="font-space font-bold text-2xl mb-1">Welcome back</h2>
      <p className="text-muted-foreground text-sm mb-8">Sign in to continue.</p>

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
        className="mt-4 text-sm font-medium text-primary hover:underline disabled:opacity-50"
      >
        Verify an existing signup
      </button>

      <p className="text-center text-sm text-muted-foreground mt-6">
        Don't have an account?{' '}
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onSwitchToSignUp(email.trim())}
          className="text-primary font-medium hover:underline"
        >
          Sign up
        </button>
      </p>
    </div>
  );
}

function VerifyEmail({ email, onBack, onChangeEmail }) {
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
        await auth.verifySignup(email, code);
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
      <h2 className="font-space font-bold text-2xl mb-1">Verify your email</h2>
      <p className="text-muted-foreground text-sm mb-8">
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

  function verifyEmail(email) {
    setVerificationEmail(email);
    setMode('verify');
  }

  function signUp(email) {
    setVerificationEmail(email);
    setMode('signup');
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-background text-foreground">
      <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-8 px-6 py-10 md:grid-cols-2 md:gap-16">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" className="h-12 w-12 rounded-xl object-contain md:h-20 md:w-20" />
          <h1 className="font-space text-2xl font-bold tracking-tight md:text-5xl">Fit Mirror</h1>
        </div>
        <div className="flex justify-center rounded-3xl border border-border bg-card p-5 shadow-xl sm:p-9">
          {mode === 'login' && (
            <LoginForm initialEmail={verificationEmail} onSwitchToSignUp={signUp} onVerifyEmail={verifyEmail} />
          )}
          {mode === 'signup' && (
            <SignUpFlow initialEmail={verificationEmail} onDone={verifyEmail} onSwitchToLogin={() => setMode('login')} />
          )}
          {mode === 'verify' && (
            <VerifyEmail
              email={verificationEmail}
              onBack={() => setMode('login')}
              onChangeEmail={() => setMode('signup')}
            />
          )}
        </div>
      </div>
    </main>
  );
}
