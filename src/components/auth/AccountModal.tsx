import React, { useEffect, useState } from 'react';
import {
  X,
  Shield,
  KeyRound,
  MonitorSmartphone,
  Trash2,
  Copy,
  Check,
  UserPlus,
  Users,
  RefreshCw,
  AlertCircle,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { accountService, AuthSessionInfo, Invitation, ServerAccount } from '../../services/accountService';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Tab = 'security' | 'sessions' | 'invitations' | 'accounts' | 'limits';

export const AccountModal: React.FC<AccountModalProps> = ({ isOpen, onClose }) => {
  const {
    user,
    changePassword,
    listSessions,
    revokeSession,
    createRecoveryCode,
    hasServerAccounts,
  } = useAuth();

  const [tab, setTab] = useState<Tab>('security');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwStatus, setPwStatus] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [sessions, setSessions] = useState<AuthSessionInfo[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'host' | 'admin'>('host');
  const [inviteWorkspace, setInviteWorkspace] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);

  const [accounts, setAccounts] = useState<ServerAccount[]>([]);
  const [limits, setLimits] = useState<Record<string, number> | null>(null);

  const isAdmin = user?.role === 'admin';

  const loadSessions = async () => {
    setSessionsLoading(true);
    try {
      setSessions(await listSessions());
    } finally {
      setSessionsLoading(false);
    }
  };

  const loadInvitations = async () => {
    setInvitations(await accountService.listInvitations());
  };

  const loadAccounts = async () => {
    setAccounts(await accountService.listAccounts());
  };

  useEffect(() => {
    if (!isOpen) return;
    setPwStatus(null);
    setRecoveryCode(null);
    if (tab === 'sessions') loadSessions();
    if (tab === 'invitations') loadInvitations();
    if (tab === 'accounts') loadAccounts();
    if (tab === 'limits') {
      fetch('/api/limits')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setLimits(d))
        .catch(() => setLimits(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwStatus(null);
    setPwLoading(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (res.success) {
        setPwStatus({ type: 'ok', message: 'Password changed. Other sessions were signed out.' });
        setCurrentPassword('');
        setNewPassword('');
      } else {
        setPwStatus({ type: 'error', message: res.error || 'Could not change password.' });
      }
    } finally {
      setPwLoading(false);
    }
  };

  const handleCreateRecovery = async () => {
    const code = await createRecoveryCode();
    if (code) {
      setRecoveryCode(code);
      setCopied(false);
    } else {
      setPwStatus({ type: 'error', message: 'Could not create a recovery code.' });
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);
    setInviteLoading(true);
    try {
      const res = await accountService.createInvitation({
        email: inviteEmail.trim() || undefined,
        role: inviteRole,
        workspaceName: inviteWorkspace.trim() || undefined,
      });
      if (res.error) {
        setInviteError(res.error);
      } else {
        setInviteEmail('');
        setInviteWorkspace('');
        await loadInvitations();
      }
    } finally {
      setInviteLoading(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
    { id: 'sessions', label: 'Sessions', icon: <MonitorSmartphone className="w-4 h-4" /> },
    { id: 'invitations', label: 'Invitations', icon: <UserPlus className="w-4 h-4" />, adminOnly: true },
    { id: 'accounts', label: 'Accounts', icon: <Users className="w-4 h-4" />, adminOnly: true },
    { id: 'limits', label: 'Limits', icon: <AlertCircle className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-3xl max-h-[90dvh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-slate-900 truncate">Account & workspace</h2>
              <p className="text-[0.6875rem] font-semibold text-slate-500 truncate">
                {user?.displayName} · {user?.email} · {user?.role}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
            aria-label="Close account settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-3 flex gap-1 border-b border-slate-200 shrink-0 overflow-x-auto">
          {tabs
            .filter((t) => !t.adminOnly || isAdmin)
            .map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-2 text-xs font-bold rounded-t-lg flex items-center gap-1.5 whitespace-nowrap transition ${
                  tab === t.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!hasServerAccounts && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[0.6875rem] font-bold text-amber-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              No server accounts exist yet. Create the first one from the Sign In → Register form to enable
              passwords, sessions and invitations.
            </div>
          )}

          {tab === 'security' && (
            <>
              <form onSubmit={handleChangePassword} className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-500" /> Change password
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    required
                  />
                  <input
                    type="password"
                    placeholder="New password (8+ characters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    required
                  />
                </div>
                {pwStatus && (
                  <p
                    className={`text-xs font-bold ${
                      pwStatus.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {pwStatus.message}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={pwLoading}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  {pwLoading ? 'Updating…' : 'Update password'}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-500" /> Recovery code
                </h3>
                <p className="text-xs text-slate-500">
                  Generate a one-time code you can use to reset your password if you lose it. Store it
                  somewhere safe — it is shown only once.
                </p>
                <button
                  onClick={handleCreateRecovery}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
                >
                  Generate recovery code
                </button>
                {recoveryCode && (
                  <div className="flex items-center gap-2 bg-slate-900 text-white rounded-xl px-4 py-3">
                    <code className="text-sm font-mono font-bold tracking-wider flex-1">{recoveryCode}</code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(recoveryCode).catch(() => {});
                        setCopied(true);
                      }}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                      title="Copy code"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'sessions' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Active sessions</h3>
                <button
                  onClick={loadSessions}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                  title="Refresh"
                >
                  <RefreshCw className={`w-4 h-4 ${sessionsLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              {sessions.length === 0 && (
                <p className="text-xs text-slate-500">No server sessions (you may be signed in locally).</p>
              )}
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 border border-slate-200 rounded-xl p-3"
                >
                  <MonitorSmartphone className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {s.userAgent || 'Unknown device'} {s.current && '(this device)'}
                    </p>
                    <p className="text-[0.6875rem] text-slate-500">
                      Started {new Date(s.createdAt).toLocaleString()} · expires{' '}
                      {new Date(s.expiresAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      await revokeSession(s.id);
                      loadSessions();
                    }}
                    className="p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                    title="Revoke session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'invitations' && isAdmin && (
            <div className="space-y-4">
              <form onSubmit={handleCreateInvitation} className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-slate-500" /> Invite a host
                </h3>
                <p className="text-xs text-slate-500">
                  Invitations are single-use and expire after 24 hours. You can create up to 20 per day.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      placeholder="Email (optional)"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Workspace name (optional)"
                    value={inviteWorkspace}
                    onChange={(e) => setInviteWorkspace(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'host' | 'admin')}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  >
                    <option value="host">Host</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {inviteError && <p className="text-xs font-bold text-rose-600">{inviteError}</p>}
                <button
                  type="submit"
                  disabled={inviteLoading}
                  className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  {inviteLoading ? 'Creating…' : 'Create invitation link'}
                </button>
              </form>

              <div className="space-y-2 pt-3 border-t border-slate-200">
                {invitations.length === 0 && (
                  <p className="text-xs text-slate-500">No invitations yet.</p>
                )}
                {invitations.map((inv) => {
                  const link = `${window.location.origin}/?invite=${inv.token}`;
                  const expired = inv.expiresAt < Date.now();
                  return (
                    <div key={inv.id} className="border border-slate-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {inv.email || 'Any email'} · {inv.role}
                            {inv.workspaceName ? ` · ${inv.workspaceName}` : ''}
                          </p>
                          <p className="text-[0.6875rem] text-slate-500">
                            {inv.usedAt
                              ? `Used ${new Date(inv.usedAt).toLocaleString()}`
                              : expired
                              ? 'Expired'
                              : `Expires ${new Date(inv.expiresAt).toLocaleString()}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => navigator.clipboard.writeText(link).catch(() => {})}
                            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                            title="Copy invitation link"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={async () => {
                              await accountService.deleteInvitation(inv.id);
                              loadInvitations();
                            }}
                            className="p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                            title="Delete invitation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <code className="block text-[0.625rem] text-slate-500 truncate">{link}</code>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'accounts' && isAdmin && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">All accounts</h3>
                <button
                  onClick={loadAccounts}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                  title="Refresh"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              {accounts.length === 0 && (
                <p className="text-xs text-slate-500">No server accounts yet.</p>
              )}
              {accounts.map((a) => (
                <div key={a.id} className="flex items-center gap-3 border border-slate-200 rounded-xl p-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {a.displayName} <span className="text-slate-400">({a.email})</span>
                    </p>
                    <p className="text-[0.6875rem] text-slate-500">
                      {a.role}
                      {a.disabled ? ' · disabled' : ''}
                    </p>
                  </div>
                  <select
                    value={a.role}
                    onChange={async (e) => {
                      await accountService.updateAccount(a.id, {
                        role: e.target.value as 'admin' | 'host' | 'player',
                      });
                      loadAccounts();
                    }}
                    className="px-2 py-1.5 rounded-lg border border-slate-200 text-[0.6875rem] bg-white"
                  >
                    <option value="admin">admin</option>
                    <option value="host">host</option>
                    <option value="player">player</option>
                  </select>
                  <button
                    onClick={async () => {
                      await accountService.updateAccount(a.id, { disabled: !a.disabled });
                      loadAccounts();
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[0.6875rem] font-bold border transition ${
                      a.disabled
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    {a.disabled ? 'Enable' : 'Disable'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'limits' && (
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">Server limits</h3>
              <p className="text-xs text-slate-500">
                These values are enforced by the QuizMaster server. They are shown here so hosts know
                what to expect before a large event.
              </p>
              {!limits && (
                <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Could not reach the server limits endpoint. The app may be running without the API.
                </p>
              )}
              {limits && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    ['Max participants per game', limits.maxParticipants],
                    ['Max image long edge (px)', limits.maxImageLongEdge],
                    ['Max private media size (MB)', Math.round(limits.maxMediaBytes / (1024 * 1024))],
                    ['Max quiz bundle size (MB)', Math.round(limits.maxBundleBytes / (1024 * 1024))],
                    ['Max audio upload size (MB)', Math.round(limits.maxAudioBytes / (1024 * 1024))],
                    ['Image cache budget (MB)', Math.round(limits.imageCacheBytes / (1024 * 1024))],
                    ['Cached images', limits.imageCacheEntries],
                    ['Image cache TTL (min)', Math.round(limits.imageCacheTtlMs / 60000)],
                    ['API writes per minute', limits.apiWritesPerMinute],
                    ['Sign-in attempts / 5 min', limits.loginAttemptsPer5Minutes],
                    ['Invitations per day', limits.invitationsPerDay],
                    ['Session length (hours)', limits.authSessionHours],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                    >
                      <span className="text-[0.6875rem] font-bold text-slate-600">{label}</span>
                      <span className="text-xs font-black text-slate-900 font-mono">{value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
