export interface ServerAccount {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'host' | 'player';
  disabled?: boolean;
  createdAt?: number;
}

export interface AuthSessionInfo {
  id: string;
  createdAt: number;
  expiresAt: number;
  userAgent: string;
  current: boolean;
}

export interface Invitation {
  id: string;
  token: string;
  email: string | null;
  role: 'admin' | 'host';
  workspaceName: string | null;
  createdBy: string;
  createdAt: number;
  expiresAt: number;
  usedAt: number | null;
  usedBy: string | null;
}

export interface AuthResult {
  success: boolean;
  account?: ServerAccount;
  error?: string;
  /** True when the API could not be reached at all (e.g. static hosting). */
  offline?: boolean;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null; offline: boolean }> {
  try {
    const res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    let data: T | null = null;
    try {
      data = (await res.json()) as T;
    } catch {
      data = null;
    }
    return { ok: res.ok, status: res.status, data, offline: false };
  } catch {
    return { ok: false, status: 0, data: null, offline: true };
  }
}

export const accountService = {
  async status(): Promise<{ hasAccounts: boolean; inviteOnly: boolean; offline: boolean }> {
    const res = await request<{ hasAccounts: boolean; inviteOnly: boolean }>('/api/auth/status');
    if (res.offline) return { hasAccounts: false, inviteOnly: false, offline: true };
    return {
      hasAccounts: !!res.data?.hasAccounts,
      inviteOnly: !!res.data?.inviteOnly,
      offline: false,
    };
  },

  async me(): Promise<{ account: ServerAccount; expiresAt: number } | null> {
    const res = await request<{ account: ServerAccount; expiresAt: number }>('/api/auth/me');
    return res.ok && res.data ? res.data : null;
  },

  async login(email: string, password: string): Promise<AuthResult> {
    const res = await request<{ account: ServerAccount; error?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.offline) return { success: false, offline: true, error: 'Server unreachable.' };
    if (!res.ok) return { success: false, error: res.data?.error || 'Sign-in failed.' };
    return { success: true, account: res.data?.account };
  },

  async register(
    email: string,
    password: string,
    displayName: string,
    invitationToken?: string
  ): Promise<AuthResult> {
    const res = await request<{ account: ServerAccount; error?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName, invitationToken }),
    });
    if (res.offline) return { success: false, offline: true, error: 'Server unreachable.' };
    if (!res.ok) return { success: false, error: res.data?.error || 'Registration failed.' };
    return { success: true, account: res.data?.account };
  },

  async logout(): Promise<void> {
    await request('/api/auth/logout', { method: 'POST' });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<AuthResult> {
    const res = await request<{ error?: string }>('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.offline) return { success: false, offline: true, error: 'Server unreachable.' };
    if (!res.ok) return { success: false, error: res.data?.error || 'Could not change password.' };
    return { success: true };
  },

  async listSessions(): Promise<AuthSessionInfo[]> {
    const res = await request<{ sessions: AuthSessionInfo[] }>('/api/auth/sessions');
    return res.ok && Array.isArray(res.data?.sessions) ? res.data!.sessions : [];
  },

  async revokeSession(id: string): Promise<void> {
    await request(`/api/auth/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async createRecoveryCode(): Promise<string | null> {
    const res = await request<{ code: string }>('/api/auth/recovery-code', { method: 'POST' });
    return res.ok && res.data?.code ? res.data.code : null;
  },

  async recover(email: string, recoveryCode: string, newPassword: string): Promise<AuthResult> {
    const res = await request<{ account: ServerAccount; error?: string }>('/api/auth/recover', {
      method: 'POST',
      body: JSON.stringify({ email, recoveryCode, newPassword }),
    });
    if (res.offline) return { success: false, offline: true, error: 'Server unreachable.' };
    if (!res.ok) return { success: false, error: res.data?.error || 'Recovery failed.' };
    return { success: true, account: res.data?.account };
  },

  async listInvitations(): Promise<Invitation[]> {
    const res = await request<{ invitations: Invitation[] }>('/api/invitations');
    return res.ok && Array.isArray(res.data?.invitations) ? res.data!.invitations : [];
  },

  async createInvitation(input: {
    email?: string;
    role?: 'admin' | 'host';
    workspaceName?: string;
  }): Promise<{ invitation?: Invitation; error?: string }> {
    const res = await request<{ invitation: Invitation; error?: string }>('/api/invitations', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (!res.ok) return { error: res.data?.error || 'Could not create invitation.' };
    return { invitation: res.data?.invitation };
  },

  async deleteInvitation(id: string): Promise<void> {
    await request(`/api/invitations/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async listAccounts(): Promise<ServerAccount[]> {
    const res = await request<{ accounts: ServerAccount[] }>('/api/admin/accounts');
    return res.ok && Array.isArray(res.data?.accounts) ? res.data!.accounts : [];
  },

  async updateAccount(
    id: string,
    patch: { role?: 'admin' | 'host' | 'player'; disabled?: boolean }
  ): Promise<{ account?: ServerAccount; error?: string }> {
    const res = await request<{ account: ServerAccount; error?: string }>(
      `/api/admin/accounts/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    );
    if (!res.ok) return { error: res.data?.error || 'Could not update account.' };
    return { account: res.data?.account };
  },
};
