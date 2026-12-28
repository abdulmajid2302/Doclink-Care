import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Eye, EyeOff, Loader2, Mail, MailCheck, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import TurnstileWidget from './TurnstileWidget';
import { useT } from '../../i18n/useT';

/**
 * Password reset by 6-digit code — works without SMS/Firebase.
 *
 * The user picks how the code arrives: WhatsApp (self-hosted OpenWA-OTP
 * gateway) or email. WhatsApp can only go to the number already on file —
 * the server enforces that, because accepting any number would let an
 * attacker redirect a victim's code to their own phone.
 * Same server endpoints the app uses:
 *   POST {base}/send-otp → POST {base}/verify-otp → POST {base}/reset-password
 * Doctors also confirm their PMDC number (the server requires it).
 */
const EmailCodeReset = ({ role = 'patient', onDone }) => {
    const { t } = useT();
    const base = role === 'doctor' ? '/api/doctor' : '/api/patient';
    const [step, setStep] = useState(0);
    const [busy, setBusy] = useState(false);
    const [email, setEmail] = useState('');
    const [pmdc, setPmdc] = useState('');
    const [channel, setChannel] = useState('whatsapp');
    const [phone, setPhone] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [show, setShow] = useState(false);
    const [error, setError] = useState('');
    const [cooldown, setCooldown] = useState(0);
    const [turnstileToken, setTurnstileToken] = useState('');

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    const identity = () => ({
        email: email.trim().toLowerCase(),
        ...(role === 'doctor' ? { pmdcNumber: pmdc.trim().toUpperCase() } : {}),
        channel,
        // Only meaningful for WhatsApp; the server matches it against the number
        // already registered on the account.
        ...(channel === 'whatsapp' ? { phone: phone.trim() } : {}),
    });

    const run = async (fn) => {
        setBusy(true);
        setError('');
        try {
            await fn();
            return true;
        } catch (err) {
            setError(err?.message || 'Something went wrong. Please try again.');
            return false;
        } finally {
            setBusy(false);
        }
    };

    const send = async (e, resend = false) => {
        e?.preventDefault();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError('Enter the email you signed up with.');
        if (role === 'doctor' && pmdc.trim().length < 6) return setError('Enter your PMDC number.');
        if (channel === 'whatsapp' && phone.replace(/\D/g, '').length < 7) return setError('Enter the WhatsApp number registered on your account.');
        const ok = await run(() => api(`${base}/send-otp`, { method: 'POST', skipAuth: true, body: { ...identity(), ...(turnstileToken ? { turnstileToken } : {}) } }));
        if (!ok) return;
        setCooldown(60);
        if (resend) toast.success(t('A new code is on its way.'));
        else setStep(1);
    };

    const verify = async (e) => {
        e?.preventDefault();
        if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code we sent you.');
        const ok = await run(() => api(`${base}/verify-otp`, { method: 'POST', skipAuth: true, body: { ...identity(), otp: code } }));
        if (ok) setStep(2);
    };

    const rules = [
        [password.length >= 8, 'At least 8 characters'],
        [/[A-Z]/.test(password), 'One capital letter'],
        [/[a-z]/.test(password), 'One small letter'],
        [/\d/.test(password), 'One number'],
    ];

    const reset = async (e) => {
        e?.preventDefault();
        if (!rules.every(([ok]) => ok)) return setError('Your new password needs all four ticks.');
        if (confirm !== password) return setError('Passwords do not match.');
        const ok = await run(() => api(`${base}/reset-password`, {
            method: 'POST', skipAuth: true, body: { ...identity(), otp: code, newPassword: password },
        }));
        if (ok) {
            toast.success(t('Password changed. Please sign in.'));
            onDone?.();
        }
    };

    const input = 'w-full px-4 py-3.5 rounded-xl border-2 border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold outline-none focus:border-[#38b6ff]';
    const button = 'w-full py-4 rounded-2xl bg-[#38b6ff] text-white font-black uppercase tracking-widest text-sm disabled:opacity-60 inline-flex items-center justify-center gap-2';

    const choices = [
        { id: 'whatsapp', label: 'WhatsApp', hint: 'To your number', Icon: MessageCircle },
        { id: 'email', label: 'Email', hint: 'To your inbox', Icon: Mail },
    ];

    return (
        <div className="space-y-4">
            {step === 0 && (
                <form onSubmit={send} className="space-y-4">
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t('Choose where we should send your 6-digit code.')}</p>
                    <input className={input} type="email" autoComplete="email" placeholder="name@example.com" aria-label={t('Email')} value={email} onChange={(e) => setEmail(e.target.value)} />
                    {role === 'doctor' && (
                        <input className={input} placeholder={t('PMDC number (e.g. 12345-P)')} aria-label={t('PMDC number')} value={pmdc}
                            onChange={(e) => setPmdc(e.target.value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 15))} />
                    )}
                    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('Delivery method')}>
                        {choices.map(({ id, label, hint, Icon }) => {
                            const active = channel === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => { setChannel(id); setError(''); }}
                                    className={`rounded-2xl border-2 px-3 py-3.5 text-left transition ${active
                                        ? 'border-[#38b6ff] bg-[#38b6ff]/5'
                                        : 'border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-slate-200 dark:hover:border-slate-600'}`}
                                >
                                    <span className="flex items-center gap-2">
                                        <Icon className={`w-5 h-5 ${active ? 'text-[#38b6ff]' : 'text-slate-400'}`} />
                                        <span className={`text-sm font-black ${active ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>{label}</span>
                                    </span>
                                    <span className="mt-1 block text-xs font-semibold text-slate-400">{hint}</span>
                                </button>
                            );
                        })}
                    </div>
                    {channel === 'whatsapp' && (
                        <div>
                            <input className={input} type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" aria-label={t('WhatsApp number')} value={phone}
                                onChange={(e) => setPhone(e.target.value)} />
                            <p className="mt-2 text-xs font-semibold text-slate-400">{t('Use the WhatsApp number registered on your account — we cannot send to any other number.')}</p>
                        </div>
                    )}
                    <TurnstileWidget onVerify={setTurnstileToken} />
                    {error && <p className="text-sm font-bold text-red-500">{error}</p>}
                    <button className={button} disabled={busy}>{busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <MailCheck className="w-5 h-5" />} Send code</button>
                </form>
            )}
            {step === 1 && (
                <form onSubmit={verify} className="space-y-4">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {channel === 'whatsapp'
                            ? t('If an account exists for')
                            : t('If an account exists for')} <b>{email.trim()}</b>
                        {channel === 'whatsapp'
                            ? t(', a code is on its way to your WhatsApp number. It expires in a few minutes.')
                            : t(', a code is on its way to your email. Check your inbox and spam — it expires in a few minutes.')}
                    </p>
                    <input className={`${input} text-center text-3xl tracking-[0.5em]`} inputMode="numeric" autoComplete="one-time-code" placeholder="••••••" aria-label={t('6-digit code')}
                        value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                    {error && <p className="text-sm font-bold text-red-500">{error}</p>}
                    <button className={button} disabled={busy}>{busy && <Loader2 className="w-5 h-5 animate-spin" />} Verify code</button>
                    <div className="flex items-center justify-center gap-4">
                        <button type="button" onClick={(e) => send(e, true)} disabled={busy || cooldown > 0} className="text-sm font-bold text-[#38b6ff] disabled:text-slate-400">
                            {cooldown > 0 ? `Send a new code in ${cooldown}s` : 'Didn’t get it? Send a new code'}
                        </button>
                        <button type="button" onClick={() => { setStep(0); setCode(''); setError(''); }} disabled={busy} className="text-sm font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                            {t('Change method')}
                        </button>
                    </div>
                </form>
            )}
            {step === 2 && (
                <form onSubmit={reset} className="space-y-4">
                    <div className="relative">
                        <input className={input} type={show ? 'text' : 'password'} autoComplete="new-password" placeholder={t('New password')} aria-label={t('New password')} value={password} onChange={(e) => setPassword(e.target.value)} />
                        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                            {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                    <ul className="space-y-1">
                        {rules.map(([ok, label]) => (
                            <li key={label} className={`flex items-center gap-2 text-sm ${ok ? 'text-emerald-600' : 'text-slate-500'}`}>
                                {ok ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />} {label}
                            </li>
                        ))}
                    </ul>
                    <input className={input} type={show ? 'text' : 'password'} autoComplete="new-password" placeholder={t('Confirm new password')} aria-label={t('Confirm new password')} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                    {error && <p className="text-sm font-bold text-red-500">{error}</p>}
                    <button className={button} disabled={busy}>{busy && <Loader2 className="w-5 h-5 animate-spin" />} Save new password</button>
                </form>
            )}
        </div>
    );
};

export default EmailCodeReset;
