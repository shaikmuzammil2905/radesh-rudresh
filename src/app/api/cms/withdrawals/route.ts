import { NextResponse } from 'next/server';
import { getWithdrawals, saveWithdrawal, updateWithdrawalStatus } from '@/lib/db';
import { WithdrawalPaymentStatus, WithdrawalRequest } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ADMIN_TOKEN = 'radhesh-rudresh-authenticated-admin';

const ALLOWED_PAYMENT_STATUSES: WithdrawalPaymentStatus[] = [
  'Pending',
  'Payment Submitted',
  'Payment Processing',
  'Paid',
  'Payment Verified',
  'Approved',
  'Completed',
  'Failed',
  'Rejected',
];

function isAdminRequest(req: Request): boolean {
  const header = req.headers.get('cookie') || '';
  return header.includes(`rr_admin_token=${ADMIN_TOKEN}`);
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const vendorId = searchParams.get('vendorId');
    const isAdmin = isAdminRequest(req);

    let withdrawals = await getWithdrawals();

    if (vendorId && !isAdmin) {
      withdrawals = withdrawals.filter((w) => w.vendorId === vendorId || !w.vendorId);
    }

    return NextResponse.json(
      { success: true, withdrawals },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const amountNum = Number(body.amount);

    if (!body.beneficiaryName || !String(body.beneficiaryName).trim()) {
      return NextResponse.json({ success: false, message: 'Vendor / Beneficiary name is required' }, { status: 400 });
    }
    if (!body.bankName || !String(body.bankName).trim()) {
      return NextResponse.json({ success: false, message: 'Bank name is required' }, { status: 400 });
    }
    if (!body.accountNumber || String(body.accountNumber).trim().length < 6) {
      return NextResponse.json({ success: false, message: 'Valid bank account number is required' }, { status: 400 });
    }
    if (!body.ifsc || !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(String(body.ifsc).trim())) {
      return NextResponse.json({ success: false, message: 'Valid 11-character IFSC code is required (e.g. HDFC0001234)' }, { status: 400 });
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return NextResponse.json({ success: false, message: 'Valid positive payment amount is required' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const id = body.id || `WDR-${Math.floor(1000 + Math.random() * 9000)}`;
    const transactionId = body.transactionId || `TXN-${Date.now().toString().slice(-8)}`;
    const hasScreenshot = Boolean(body.screenshotUrl && String(body.screenshotUrl).trim());

    const withdrawal: WithdrawalRequest = {
      id,
      vendorId: body.vendorId || undefined,
      vendorPhone: body.vendorPhone || undefined,
      vendorEmail: body.vendorEmail || undefined,
      transactionId,
      beneficiaryName: String(body.beneficiaryName).trim(),
      beneficiaryType: body.beneficiaryType === 'Worker' ? 'Worker' : 'Vendor',
      amount: Math.round(amountNum * 100) / 100,
      bankName: String(body.bankName).trim(),
      accountNumber: String(body.accountNumber).trim(),
      ifsc: String(body.ifsc).trim().toUpperCase(),
      paymentMethod: body.paymentMethod || 'Debit Card / Bank Payout',
      screenshotUrl: hasScreenshot ? String(body.screenshotUrl).trim() : undefined,
      status: hasScreenshot ? 'Payment Submitted' : 'Pending',
      requestedAt: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      updatedAt: nowIso,
    };

    const saved = await saveWithdrawal(withdrawal);
    return NextResponse.json({ success: true, withdrawal: saved }, { headers: NO_STORE_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, status, screenshotUrl, adminNotes, vendorId, fallbackRecord } = body;
    const isAdmin = isAdminRequest(req);

    if (!id) {
      return NextResponse.json({ success: false, message: 'Withdrawal ID is required' }, { status: 400 });
    }

    // Ensure record exists in container if passed from Admin UI
    const existingList = await getWithdrawals();
    const existing = existingList.find((w) => w.id === id);
    if (!existing && isAdmin && fallbackRecord && fallbackRecord.id === id) {
      await saveWithdrawal(fallbackRecord);
    }

    // Vendor can only upload screenshot for their own payment request
    if (!isAdmin) {
      if (!vendorId || (existing?.vendorId && existing.vendorId !== vendorId)) {
        return NextResponse.json(
          { success: false, message: 'Forbidden: Only Admin can update payout status' },
          { status: 403 }
        );
      }
      if (!screenshotUrl) {
        return NextResponse.json(
          { success: false, message: 'Forbidden: Vendors can only attach payment screenshots' },
          { status: 403 }
        );
      }
      const updated = await updateWithdrawalStatus(id, 'Payment Submitted', { screenshotUrl });
      if (!updated) {
        return NextResponse.json({ success: false, message: 'Payment request not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, withdrawal: updated }, { headers: NO_STORE_HEADERS });
    }

    if (!status || !ALLOWED_PAYMENT_STATUSES.includes(status)) {
      return NextResponse.json({ success: false, message: 'Invalid payment status' }, { status: 400 });
    }

    const updated = await updateWithdrawalStatus(id, status, {
      screenshotUrl,
      adminNotes,
    });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Withdrawal not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, withdrawal: updated }, { headers: NO_STORE_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
