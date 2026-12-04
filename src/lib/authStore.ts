export type UserRole = 'customer' | 'vendor' | 'worker' | 'admin';
export type AccountStatus = 'pending' | 'approved' | 'rejected';

export interface PlatformUser {
  id: string;
  role: UserRole;
  name: string;
  identifier: string; // normalized mobile or email
  rawIdentifier: string; // display format
  password: string;
  status: AccountStatus;
  submittedAt: string;
  phone?: string;
  email?: string;
  city?: string;
  // Vendor details
  shopName?: string;
  businessName?: string;
  gstNumber?: string;
  // Worker details
  specialty?: string;
  experienceYears?: number;
  ratePerSqFt?: number;
  dailyRate?: number;
  available?: boolean;
}

const STORAGE_KEY = 'rr_platform_users_v1';
const SESSION_KEY = 'rr_active_session_v1';
const SYNC_EVENT = 'rr-users-updated';

const SEED_USERS: PlatformUser[] = [
  {
    id: 'usr-admin-1',
    role: 'admin',
    name: 'Super Admin',
    identifier: 'admin@radhesh.com',
    rawIdentifier: 'admin@radhesh.com',
    email: 'admin@radhesh.com',
    password: 'admin123',
    status: 'approved',
    submittedAt: 'System Default',
  },
  {
    id: 'usr-admin-2',
    role: 'admin',
    name: 'Enterprise Super Admin',
    identifier: 'admin@radheshrudresh.com',
    rawIdentifier: 'admin@radheshrudresh.com',
    email: 'admin@radheshrudresh.com',
    password: 'Admin@Rudra2026!',
    status: 'approved',
    submittedAt: 'System Default',
  },
];

export function normalizeIdentifier(value: string): string {
  return value.trim().toLowerCase();
}

function matchesIdentifier(user: PlatformUser, normId: string): boolean {
  if (user.identifier === normId) return true;
  if (user.email && normalizeIdentifier(user.email) === normId) return true;
  if (user.phone && normalizeIdentifier(user.phone) === normId) return true;
  const digitsInput = normId.replace(/\D/g, '');
  if (digitsInput.length >= 10) {
    const digitsUser = (user.phone || user.identifier).replace(/\D/g, '');
    if (digitsUser.endsWith(digitsInput.slice(-10)) && digitsInput.length >= 10) {
      return true;
    }
  }
  return false;
}

export function getAllPlatformUsers(): PlatformUser[] {
  if (typeof window === 'undefined') return SEED_USERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_USERS));
      return SEED_USERS;
    }
    const parsed = JSON.parse(raw) as PlatformUser[];
    const hasAdmin = parsed.some((u) => u.role === 'admin');
    if (!hasAdmin) {
      const merged = [...SEED_USERS, ...parsed];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return SEED_USERS;
  }
}

function saveAllPlatformUsers(users: PlatformUser[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  window.dispatchEvent(new Event(SYNC_EVENT));
}

export function subscribePlatformUsers(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(SYNC_EVENT, callback);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(SYNC_EVENT, callback);
  };
}

export function registerPlatformUser(input: {
  role: Exclude<UserRole, 'admin'>;
  name: string;
  identifier: string;
  password: string;
  phone?: string;
  email?: string;
  city?: string;
  shopName?: string;
  businessName?: string;
  gstNumber?: string;
  specialty?: string;
  experienceYears?: number;
  ratePerSqFt?: number;
  dailyRate?: number;
}): { ok: boolean; user?: PlatformUser; error?: string } {
  const normId = normalizeIdentifier(input.identifier);
  const cleanPass = input.password.trim();
  const cleanName = input.name.trim();

  if (!cleanName || !normId || !cleanPass) {
    return { ok: false, error: 'All required fields must be filled.' };
  }

  const users = getAllPlatformUsers();
  const existing = users.find((u) => matchesIdentifier(u, normId) && u.role === input.role);

  if (existing && existing.status === 'approved') {
    return {
      ok: false,
      error: 'This Mobile/Email is already registered and approved. Please Login.',
    };
  }

  const requiresApproval = input.role === 'vendor' || input.role === 'worker';

  const newUser: PlatformUser = {
    id: `usr-${input.role}-${Date.now()}`,
    role: input.role,
    name: cleanName,
    identifier: normId,
    rawIdentifier: input.identifier.trim(),
    password: cleanPass,
    status: requiresApproval ? 'pending' : 'approved',
    submittedAt: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
    phone: input.phone?.trim() || input.identifier.trim(),
    email: input.email?.trim() || (input.identifier.includes('@') ? input.identifier.trim() : undefined),
    city: input.city?.trim() || 'Hyderabad',
    shopName: input.role === 'vendor' ? (input.shopName || input.businessName)?.trim() : undefined,
    businessName: input.role === 'vendor' ? (input.businessName || input.shopName)?.trim() : undefined,
    gstNumber: input.role === 'vendor' ? input.gstNumber?.trim() : undefined,
    specialty: input.role === 'worker' ? input.specialty?.trim() : undefined,
    experienceYears: input.role === 'worker' ? input.experienceYears || 2 : undefined,
    ratePerSqFt: input.role === 'worker' ? input.ratePerSqFt || 40 : undefined,
    dailyRate: input.role === 'worker' ? input.dailyRate || (input.ratePerSqFt || 40) * 20 : undefined,
    available: input.role === 'worker' ? true : undefined,
  };

  const updated = [
    newUser,
    ...users.filter((u) => !(matchesIdentifier(u, normId) && u.role === input.role)),
  ];
  saveAllPlatformUsers(updated);

  // Best-effort sync to optional server API
  if (typeof fetch !== 'undefined') {
    fetch('/api/auth/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'register', user: newUser }),
    }).catch(() => {});
  }

  return { ok: true, user: newUser };
}

export function updateUserApprovalStatus(
  userId: string,
  status: AccountStatus
): PlatformUser[] {
  const users = getAllPlatformUsers();
  const updated = users.map((u) => (u.id === userId ? { ...u, status } : u));
  saveAllPlatformUsers(updated);

  if (typeof fetch !== 'undefined') {
    fetch('/api/auth/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'status', userId, status }),
    }).catch(() => {});
  }

  return updated;
}

export function authenticatePlatformUser(
  identifierInput: string,
  passwordInput: string,
  expectedRole?: UserRole
): { ok: boolean; user?: PlatformUser; error?: string } {
  const normId = normalizeIdentifier(identifierInput);
  const cleanPass = passwordInput.trim();

  if (!normId || !cleanPass) {
    return {
      ok: false,
      error: 'Please enter your registered Mobile/Email and Password.',
    };
  }

  const users = getAllPlatformUsers();
  const matched = users.find(
    (u) =>
      matchesIdentifier(u, normId) &&
      u.password === cleanPass &&
      (!expectedRole || u.role === expectedRole)
  );

  if (!matched) {
    return {
      ok: false,
      error: 'Invalid Mobile/Email or Password. Use your registered credentials.',
    };
  }

  if (matched.status === 'pending') {
    return {
      ok: false,
      error: `Your ${matched.role.toUpperCase()} registration is pending in Admin Centralized Approvals Hub.`,
    };
  }

  if (matched.status === 'rejected') {
    return {
      ok: false,
      error: 'Your registration request was declined by Admin.',
    };
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem(SESSION_KEY, JSON.stringify(matched));
  }
  return { ok: true, user: matched };
}

export function getActiveSession(): PlatformUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as PlatformUser) : null;
  } catch {
    return null;
  }
}

export function clearActiveSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
}
