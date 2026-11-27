import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_BACKEND_URL || '';

async function api(path, options = {}) {
  const res = await fetch(`${API_URL}/api/auth/${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Server se connect nahi ho paya');
  return data;
}
const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body) });

const input = 'w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';
const button = 'w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50';

export default function App() {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    api('me', { headers: { Authorization: `Bearer ${token}` } })
      .then((d) => { setEmail(d.user.email); setStep('done'); })
      .catch(() => localStorage.removeItem('token'));
  }, []);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  async function run(fn) {
    setError('');
    setLoading(true);
    try { await fn(); } catch (e) { setError(e.message); }
    setLoading(false);
  }

  const sendOtp = () => run(async () => {
    await post('send-otp', { email });
    setOtp('');
    setStep('otp');
    setTimer(60);
  });

  const verifyOtp = () => run(async () => {
    const { token } = await post('verify-otp', { email, otp });
    localStorage.setItem('token', token);
    setStep('done');
  });

  const logout = () => {
    localStorage.removeItem('token');
    setEmail(''); setOtp(''); setError(''); setStep('email');
  };

  const submit = (e) => {
    e.preventDefault();
    step === 'email' ? sendOtp() : verifyOtp();
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-slate-800">
          {step === 'done' ? 'Welcome 🎉' : 'Login'}
        </h1>
        <p className="mt-1 mb-6 text-sm break-words text-slate-500">
          {step === 'email' && 'Apna email daalo, OTP bhejenge'}
          {step === 'otp' && `OTP bheja gaya: ${email}`}
          {step === 'done' && `Logged in: ${email}`}
        </p>

        {step === 'done' ? (
          <button onClick={logout} className={button}>Logout</button>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {step === 'email' ? (
              <input key="email" type="email" required autoFocus placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
            ) : (
              <input key="otp" inputMode="numeric" autoComplete="one-time-code" required autoFocus
                pattern="\d{6}" maxLength={6} placeholder="••••••" value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className={`${input} text-center text-2xl tracking-[0.5em]`} />
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button disabled={loading} className={button}>
              {loading ? 'Wait...' : step === 'email' ? 'Send OTP' : 'Verify & Login'}
            </button>
            {step === 'otp' && (
              <div className="flex justify-between text-sm">
                <button type="button" onClick={() => { setStep('email'); setError(''); }} className="text-slate-500">
                  Change email
                </button>
                <button type="button" onClick={sendOtp} disabled={timer > 0 || loading}
                  className="text-indigo-600 disabled:text-slate-400">
                  {timer > 0 ? `Resend in ${timer}s` : 'Resend OTP'}
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </main>
  );
}
