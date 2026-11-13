import { useCallback, useEffect, useState } from 'react';
import { Monitor, Smartphone, LogOut, Loader2, Shield, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { getErrorMessage, beginLogoutOnce, showLogoutSuccessToast } from '../../utils/toastMessages';
import { useAuth } from '../../contexts/AuthContext';
import { ADMIN_PATH } from '../../utils/config';
import { useNavigate } from 'react-router-dom';
import { useT } from '../../i18n/useT';

const sessionsBaseForRole = (role) => {
  if (role === 'doctor') return '/api/doctor/sessions';
  if (role === 'patient') return '/api/patient/sessions';
  if (role === 'assistant') return '/api/clinic/assistant/sessions';
  if (role === 'admin') return `/api${ADMIN_PATH}/sessions`;
  return null;
};

const formatWhen = (value) => {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  } catch {
    return String(value);
  }
};

/**
 * Active devices / sessions panel for Security settings.
 * props.role — optional override; defaults to AuthContext role
 */
const ActiveSessionsPanel = ({ role: roleProp } = {}) => {
    const { t } = useT();
  const { role: authRole, logout } = useAuth();
  const role = roleProp || authRole;
  const navigate = useNavigate();
  const base = sessionsBaseForRole(role);

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const load = useCallback(async () => {
    if (!base) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api(base);
      if (res.success) setSessions(res.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, t('Could not load devices')));
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    load();
  }, [load]);

  const signOutDevice = async (id, isCurrent) => {
    if (!base) return;
    setBusyId(id);
    try {
      await api(`${base}/${id}`, { method: 'DELETE' });
      if (isCurrent) {
        if (!beginLogoutOnce()) return;
        showLogoutSuccessToast('Signed out');
        await logout(role);
        navigate('/role-selection');
        return;
      }
      showLogoutSuccessToast('Device signed out');
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, t('Something went wrong. Please try again.')));
    } finally {
      setBusyId(null);
    }
  };

  const signOutAll = async () => {
    if (!base) return;
    if (!beginLogoutOnce()) return;
    setRevokingAll(true);
    try {
      await api(`${base}/revoke-others`, {
        method: 'POST',
        body: { all: true }
      });
      showLogoutSuccessToast('Signed out of all devices');
      await logout(role);
      navigate('/role-selection');
    } catch (error) {
      toast.error(getErrorMessage(error, t('Something went wrong. Please try again.')));
      setRevokingAll(false);
    }
  };

  const signOutOthers = async () => {
    if (!base) return;
    setRevokingAll(true);
    try {
      await api(`${base}/revoke-others`, {
        method: 'POST',
        body: { all: false }
      });
      showLogoutSuccessToast('Other devices signed out');
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, t('Something went wrong. Please try again.')));
    } finally {
      setRevokingAll(false);
    }
  };

  if (!base) return null;

  return (
    <div className="mt-8 pt-6 border-t border-gray-100 dark:border-slate-800">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-black text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-500" />
            {t('Active devices')}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {t('Devices where your DocLink account is signed in. Sign out any you do not recognize.')}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="p-2 rounded-lg text-gray-400 hover:text-blue-500 hover:bg-gray-50 dark:hover:bg-slate-800"
          title={t('Refresh')}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-400 py-4">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t('Loading devices…')}
        </div>
      ) : sessions.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
          {t('No tracked sessions yet. Sign out and sign in again to start device tracking on this account.')}
        </p>
      ) : (
        <ul className="space-y-3">
          {sessions.map((s) => {
            const mobile = /iphone|ipad|android/i.test(s.deviceLabel || '');
            const Icon = mobile ? Smartphone : Monitor;
            return (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 dark:bg-slate-800/80 px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-700 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-slate-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                      {s.deviceLabel || 'Web browser'}
                      {s.isCurrent && (
                        <span className="ml-2 text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                          {t('This device')}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                      Last active {formatWhen(s.lastActiveAt)}
                      {s.ip ? ` · ${s.ip}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === s.id}
                  onClick={() => signOutDevice(s.id, s.isCurrent)}
                  className="shrink-0 text-xs font-bold text-red-500 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                >
                  {busyId === s.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign out'}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          disabled={revokingAll || sessions.length < 2}
          onClick={signOutOthers}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-40"
        >
          {t('Sign out other devices')}
        </button>
        <button
          type="button"
          disabled={revokingAll || sessions.length === 0}
          onClick={signOutAll}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-red-500 text-white hover:bg-red-600 disabled:opacity-40"
        >
          {revokingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
          Sign out all devices
        </button>
      </div>

      <p className="mt-3 text-[11px] text-gray-400">
        {t('Auto-logout: you will be signed out after 1 hour of inactivity on this device.')}
      </p>
    </div>
  );
};

export default ActiveSessionsPanel;
