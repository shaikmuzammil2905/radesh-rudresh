import { getSettings, updateSettings, getVendors, getPartners } from '@/lib/db';

export type UserRole = 'customer' | 'vendor' | 'worker' | 'admin';

export interface AuthAccount {
  id: string;
  name?: string;
  email?: string;
  mobile?: string;
  password?: string;
  role: UserRole;
  isApproved?: boolean;
  status?: 'pending' | 'approved' | 'rejected' | string;
  approvedAt?: string;
  approvedBy?: string;
  createdAt?: string;
  shopName?: string;
  gstNumber?: string;
  specialty?: string;
  experienceYears?: number;
  ratePerSqFt?: number;
  address?: string;
}

export interface LoginResult {
  ok: boolean;
  code?:
    | 'INVALID_INPUT'
    | 'INVALID_CREDENTIALS'
    | 'ROLE_MISMATCH'
    | 'PENDING_APPROVAL'
    | 'REJECTED';
  message?: string;
  user?: Omit<AuthAccount, 'password'>;
}

export const normalizeIdentifier = (value: string) => value.trim().toLowerCase();

export function isAccountApproved(account: AuthAccount): boolean {
  if (account.role === 'customer' || account.role === 'admin') {
    return true;
  }

  const normalizedStatus = (account.status || '').trim().toLowerCase();

  if (
    normalizedStatus === 'pending' ||
    normalizedStatus === 'unapproved' ||
    normalizedStatus === 'rejected'
  ) {
    return false;
  }

  return (
    account.isApproved === true ||
    normalizedStatus === 'approved' ||
    normalizedStatus === 'active' ||
    normalizedStatus === 'verified'
  );
}

export function approveAccountRecord(account: AuthAccount, approvedBy = 'Super Admin'): AuthAccount {
  return {
    ...account,
    isApproved: true,
    status: 'approved',
    approvedAt: new Date().toISOString(),
    approvedBy,
  };
}

export function authenticateWithIntegrity(params: {
  identifier: string;
  password: string;
  selectedRole: UserRole;
  accounts: AuthAccount[];
}): LoginResult {
  const cleanId = normalizeIdentifier(params.identifier);
  const cleanPassword = params.password.trim();

  if (!cleanId || !cleanPassword) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Please enter your Mobile Number/Email and Password.',
    };
  }

  const matchingAccounts = params.accounts.filter((acc) => {
    const emailMatch = acc.email ? normalizeIdentifier(acc.email) === cleanId : false;
    const mobileMatch = acc.mobile ? normalizeIdentifier(acc.mobile) === cleanId : false;
    const nameMatch = acc.name ? normalizeIdentifier(acc.name) === cleanId : false;
    return emailMatch || mobileMatch || nameMatch;
  });

  if (matchingAccounts.length === 0) {
    return {
      ok: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid credentials. Please check your details and try again.',
    };
  }

  const roleMatchedAccount =
    matchingAccounts.find((acc) => acc.role === params.selectedRole) || matchingAccounts[0];

  if (roleMatchedAccount.role !== params.selectedRole) {
    return {
      ok: false,
      code: 'ROLE_MISMATCH',
      message: `This account is registered under "${roleMatchedAccount.role}". Please select the matching role.`,
    };
  }

  if (
    roleMatchedAccount.password !== undefined &&
    roleMatchedAccount.password !== cleanPassword
  ) {
    return {
      ok: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid password. Please try again.',
    };
  }

  if ((roleMatchedAccount.status || '').toLowerCase() === 'rejected') {
    return {
      ok: false,
      code: 'REJECTED',
      message: 'Your account application was rejected. Please contact support or Admin.',
    };
  }

  if (!isAccountApproved(roleMatchedAccount)) {
    return {
      ok: false,
      code: 'PENDING_APPROVAL',
      message: 'Your account is Pending Admin Approval. Please wait for Super Admin verification.',
    };
  }

  const { password: _removed, ...safeUser } = roleMatchedAccount;

  return {
    ok: true,
    user: {
      ...safeUser,
      isApproved: true,
      status: 'approved',
    },
  };
}

export async function getStoredAuthAccounts(): Promise<AuthAccount[]> {
  try {
    const settings: any = await getSettings();
    return Array.isArray(settings?.authAccounts) ? settings.authAccounts : [];
  } catch {
    return [];
  }
}

export async function saveStoredAuthAccounts(accounts: AuthAccount[]): Promise<void> {
  await updateSettings({ authAccounts: accounts } as any);
}

export async function syncAuthAccountApproval(
  id: string,
  decision: 'approved' | 'rejected',
  approvedBy = 'Super Admin'
): Promise<AuthAccount | null> {
  const accounts = await getStoredAuthAccounts();
  let updatedTarget: AuthAccount | null = null;
  const next = accounts.map((acc) => {
    if (acc.id === id) {
      updatedTarget =
        decision === 'approved'
          ? approveAccountRecord(acc, approvedBy)
          : { ...acc, isApproved: false, status: 'rejected', approvedBy };
      return updatedTarget;
    }
    return acc;
  });
  if (updatedTarget) {
    await saveStoredAuthAccounts(next);
  }
  return updatedTarget;
}

/**
 * Merges stored authAccounts with live Vendor & Partner records from the database
 * so Admin approvals in /admin/approvals are always reflected immediately on login.
 */
export async function getMergedLiveAuthAccounts(): Promise<AuthAccount[]> {
  const [stored, vendors, partners] = await Promise.all([
    getStoredAuthAccounts(),
    getVendors().catch(() => []),
    getPartners().catch(() => []),
  ]);

  const adminEmail = process.env.ADMIN_DEFAULT_EMAIL || 'admin@radheshrudresh.com';
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@Rudra2026!';
  const adminFallback: AuthAccount = {
    id: 'admin-1',
    role: 'admin',
    name: 'Super Admin',
    email: adminEmail,
    password: adminPassword,
    isApproved: true,
    status: 'approved',
  };
  const adminAlt: AuthAccount = {
    id: 'admin-default',
    role: 'admin',
    name: 'Super Admin',
    email: 'admin@radheshrudresh.com',
    password: process.env.ADMIN_DEFAULT_PASSWORD || 'admin123',
    isApproved: true,
    status: 'approved',
  };

  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const partnerMap = new Map(partners.map((p) => [p.id, p]));

  const syncedStored = stored.map((acc) => {
    if (acc.role === 'vendor') {
      const v =
        vendorMap.get(acc.id) ||
        vendors.find(
          (item) =>
            (acc.email && item.email?.toLowerCase() === acc.email.toLowerCase()) ||
            (acc.mobile && item.phone === acc.mobile)
        );
      if (v) {
        const isApp = v.status === 'Active' || v.kycStatus === 'Approved' || v.kycStatus === 'Verified';
        const isRej = v.status === 'Rejected' || v.kycStatus === 'Rejected';
        return {
          ...acc,
          isApproved: isApp,
          status: isRej ? 'rejected' : isApp ? 'approved' : 'pending',
        };
      }
    }
    if (acc.role === 'worker') {
      const p =
        partnerMap.get(acc.id) ||
        partners.find(
          (item) =>
            (acc.email && item.email?.toLowerCase() === acc.email.toLowerCase()) ||
            (acc.mobile && item.phone === acc.mobile)
        );
      if (p) {
        const isApp = p.status === 'Approved' || p.verified === true;
        const isRej = p.status === 'Suspended';
        return {
          ...acc,
          isApproved: isApp,
          status: isRej ? 'rejected' : isApp ? 'approved' : 'pending',
        };
      }
    }
    return acc;
  });

  // Also include partners created via /api/partner/register that aren't in stored authAccounts
  const storedIds = new Set(syncedStored.map((a) => a.id));
  const partnerExtras: AuthAccount[] = partners
    .filter((p) => !storedIds.has(p.id))
    .map((p) => ({
      id: p.id,
      role: 'worker' as const,
      name: p.name,
      email: p.email,
      mobile: p.phone,
      password: p.password,
      isApproved: p.status === 'Approved' || p.verified === true,
      status: p.status === 'Approved' ? 'approved' : p.status === 'Suspended' ? 'rejected' : 'pending',
      specialty: p.skill || p.category,
      experienceYears: p.experienceYears,
      ratePerSqFt: Math.round((p.ratePerDay || 800) / 20),
    }));

  return [adminFallback, adminAlt, ...syncedStored, ...partnerExtras];
}
