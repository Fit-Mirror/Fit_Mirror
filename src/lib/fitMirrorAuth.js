const defaultApiUrl = 'https://fit-mirror-backend-k6fc.onrender.com';

export const passwordHint = 'Start with a capital letter. Use 8 to 128 characters, including a number and a special character.';
export const validSignupPassword = (value) => (
  /^[A-Z]/.test(value) && value.length >= 8 && value.length <= 128 && /[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value)
);
export const validSignupUsername = (value) => /^[a-zA-Z0-9_]{3,20}$/.test(value.trim());
export const validEmailCode = (value) => /^[0-9]{6}$/.test(value);

export function createFitMirrorAuth(supabase, apiUrl = defaultApiUrl, deviceSession) {
  const base = apiUrl.replace(/\/+$/, '');

  async function request(route, body) {
    let response;
    try {
      response = await fetch(`${base}/auth/${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error('Could not reach Fit Mirror. Check your connection and try again.');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error?.message || 'Fit Mirror could not complete the request.');
    return data;
  }

  function requireClient() {
    if (!supabase) throw new Error('Sign-in is unavailable in this preview build.');
    return supabase;
  }

  async function setSession(tokens, rememberDevice) {
    if (!tokens?.access_token || !tokens?.refresh_token) {
      throw new Error('Fit Mirror did not return a sign-in session.');
    }
    const save = () => requireClient().auth.setSession({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    });
    const { error } = await deviceSession.establishSession(rememberDevice, save);
    if (error) throw error;
  }

  return {
    async register({ email, password, username }) {
      requireClient();
      const result = await request('register', { email: email.trim(), password, username: username.trim() });
      if (result?.otp_required !== true) throw new Error('Fit Mirror did not request a verification code.');
    },
    async verifySignup(email, code, rememberDevice = false) {
      requireClient();
      if (!validEmailCode(code)) throw new Error('Enter the six-digit verification code.');
      await setSession(await request('verify-otp', { email: email.trim(), code, type: 'register' }), rememberDevice);
    },
    async login(email, password, rememberDevice = false) {
      requireClient();
      await setSession(await request('login', { email: email.trim(), password }), rememberDevice);
    },
    async resendSignup(email) {
      const { error } = await requireClient().auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
      if (error) throw error;
    },
  };
}
