import { useEffect, useRef, useState } from 'react';
import { Loader2, MailCheck, ShieldCheck, X } from 'lucide-react';
import api from '../../utils/api';
import { getDeviceId } from '../../utils/authStorage';
import { useT } from '../../i18n/useT';

/**
 * New-device sign-in ("bank style"): after a correct password on an unknown
 * device the server emails a 6-digit code. Login pages call
 * `confirmNewDevice(challenge)`; this host shows the dialog and resolves with
 * the normal login response once the code is accepted (or null if closed).
 */

let openDialog = null;

export const confirmNewDevice = (challenge) =>
    new Promise((resolve) => {
        if (!openDialog) {
            resolve(null);
            return;
        }
        openDialog(challenge, resolve);
    });

/** Adds this browser's device ID to a login body. */
export const withDevice = (body) => ({ ...body, deviceId: getDeviceId() });

export const DeviceVerificationHost = () => {
    const { t } = useT();
    const [challenge, setChallenge] = useState(null);
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [busy, setBusy] = useState(false);
    const resolver = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        openDialog = (next, resolve) => {
            resolver.current = resolve;
            setChallenge(next);
            setCode('');
            setError('');
            setInfo('');
        };
        return () => {
            openDialog = null;
        };
    }, []);

    useEffect(() => {
        if (challenge) setTimeout(() => inputRef.current?.focus(), 50);
    }, [challenge]);

    const close = (result = null) => {
        resolver.current?.(result);
        resolver.current = null;
        setChallenge(null);
    };

    const submit = async (e) => {
        e?.preventDefault();
        if (!/^\d{6}$/.test(code)) {
            setError('Enter the 6-digit code from your email.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const data = await api('/api/auth/device/verify', {
                method: 'POST',
                skipAuth: true,
                body: { challengeId: challenge.challengeId, code, deviceId: getDeviceId() },
            });
            close(data);
        } catch (err) {
            setError(err?.message || 'That code did not work. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const resend = async () => {
        setBusy(true);
        setError('');
        try {
            const data = await api('/api/auth/device/resend', {
                method: 'POST',
                skipAuth: true,
                body: { challengeId: challenge.challengeId },
            });
            setInfo(data?.message || 'A new code was sent.');
        } catch (err) {
            setError(err?.message || 'Could not send a new code.');
        } finally {
            setBusy(false);
        }
    };

    if (!challenge) return null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="device-verify-title">
            <form onSubmit={submit} className="w-full max-w-md rounded-[2rem] bg-white dark:bg-slate-900 p-8 shadow-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-start justify-between gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center text-[#38b6ff]">
                        <MailCheck className="w-6 h-6" />
                    </div>
                    <button type="button" onClick={() => close(null)} disabled={busy} aria-label={t('Cancel sign-in')} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <h2 id="device-verify-title" className="mt-5 text-2xl font-black text-slate-900 dark:text-white tracking-tight">{t("Confirm it's you")}</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    {challenge.message || `We sent a 6-digit code to ${challenge.maskedEmail}.`} You'll only be asked once on this device.
                </p>
                <input
                    ref={inputRef}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label={t('6-digit code')}
                    placeholder="••••••"
                    className="mt-6 w-full text-center text-3xl font-black tracking-[0.6em] py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-[#38b6ff]"
                />
                {error && <p className="mt-3 text-sm font-bold text-red-500">{error}</p>}
                {info && !error && <p className="mt-3 text-sm font-bold text-emerald-600">{info}</p>}
                <button type="submit" disabled={busy || code.length !== 6} className="mt-6 w-full py-4 rounded-2xl bg-slate-900 dark:bg-[#38b6ff] text-white font-black uppercase tracking-widest text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2">
                    {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                    Verify & sign in
                </button>
                <button type="button" onClick={resend} disabled={busy} className="mt-3 w-full text-sm font-bold text-[#38b6ff] disabled:opacity-50">
                    {t('Send a new code')}
                </button>
                <p className="mt-4 text-xs text-slate-400 text-center">{t('Not you trying to sign in? Close this and change your password.')}</p>
            </form>
        </div>
    );
};
