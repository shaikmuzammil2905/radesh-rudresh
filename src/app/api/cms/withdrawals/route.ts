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

    if (!isAdmin) {
      if (!vendorId) {
        return NextResponse.json(
          { success: false, message: 'Unauthorized: Vendor ID or Admin session required' },
          { status: 401 }
        );
      }
      // Strictly isolate vendor view to ONLY their own withdrawal requests
      withdrawals = withdrawals.filter((w) => w.vendorId === vendorId);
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

    if (!body.vendorId || !String(body.vendorId).trim()) {
      return NextResponse.json({ success: false, message: 'Vendor ID is required' }, { status: 400 });
    }
    if (!body.beneficiaryName || !String(body.beneficiaryName).trim()) {
      return NextResponse.json({ success: false, message: 'Vendor / Beneficiary name is required' }, { status: 400 });
    }
    if (!body.accountHolderName || !String(body.accountHolderName).trim()) {
      return NextResponse.json({ success: false, message: 'Account Holder Name is required' }, { status: 400 });
    }
    if (!body.bankName || !String(body.bankName).trim()) {
      return NextResponse.json({ success: false, message: 'Bank Name is required' }, { status: 400 });
    }
    if (!body.accountNumber || String(body.accountNumber).trim().length < 6) {
      return NextResponse.json({ success: false, message: 'Valid Bank Account Number is required' }, { status: 400 });
    }
    if (!body.ifsc || !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(String(body.ifsc).trim())) {
      return NextResponse.json({ success: false, message: 'Valid 11-character IFSC Code is required (e.g. HDFC0001234)' }, { status: 400 });
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return NextResponse.json({ success: false, message: 'Valid positive withdrawal amount is required' }, { status: 400 });
    }

    // Vendor can ONLY submit a Pending withdrawal request; Vendor CANNOT mark Paid or upload Admin payout proof
    const nowIso = new Date().toISOString();
    const id = body.id || `WD${Math.floor(10000 + Math.random() * 90000)}`;

    const withdrawal: WithdrawalRequest = {
      id,
      vendorId: String(body.vendorId).trim(),
      vendorPhone: body.vendorPhone || undefined,
      vendorEmail: body.vendorEmail || undefined,
      beneficiaryName: String(body.beneficiaryName).trim(),
      beneficiaryType: body.beneficiaryType === 'Worker' ? 'Worker' : 'Vendor',
      accountHolderName: String(body.accountHolderName).trim(),
      amount: Math.round(amountNum * 100) / 100,
      bankName: String(body.bankName).trim(),
      accountNumber: String(body.accountNumber).trim(),
      ifsc: String(body.ifsc).trim().toUpperCase(),
      status: 'Pending',
      paymentStatus: 'Pending',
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
    const {
      id,
      action,
      status,
      paymentStatus,
      paidAmount,
      paymentDate,
      transactionId,
      paymentMethod,
      screenshotUrl,
      adminNotes,
      fallbackRecord,
    } = body;

    // Strictly Admin-only: Vendors cannot process payments, mark Paid, or upload Admin payout screenshots
    if (!isAdminRequest(req)) {
      return NextResponse.json(
        { success: false, message: 'Forbidden: Only Admin can process vendor payouts and upload payment screenshots' },
        { status: 403 }
      );
    }

    if (!id) {
      return NextResponse.json({ success: false, message: 'Withdrawal ID is required' }, { status: 400 });
    }

    const existingList = await getWithdrawals();
    const existing = existingList.find((w) => w.id === id);
    if (!existing && fallbackRecord && fallbackRecord.id === id) {
      await saveWithdrawal(fallbackRecord);
    }

    const nowIso = new Date().toISOString();

    if (action === 'submit_payment' || action === 'make_payment') {
      const paidNum = Number(paidAmount ?? existing?.amount ?? 0);
      if (!Number.isFinite(paidNum) || paidNum <= 0) {
        return NextResponse.json({ success: false, message: 'Valid Paid Amount is required' }, { status: 400 });
      }
      if (!transactionId || !String(transactionId).trim()) {
        return NextResponse.json({ success: false, message: 'Transaction ID / Reference Number is required' }, { status: 400 });
      }
      if (!paymentDate || !String(paymentDate).trim()) {
        return NextResponse.json({ success: false, message: 'Payment Date is required' }, { status: 400 });
      }
      if (!screenshotUrl || !String(screenshotUrl).trim()) {
        return NextResponse.json({ success: false, message: 'Admin must upload the Payment Screenshot before submitting' }, { status: 400 });
      }

      const updated = await updateWithdrawalStatus(id, 'Paid', {
        paymentStatus: 'Completed',
        paidAmount: Math.round(paidNum * 100) / 100,
        paymentDate: String(paymentDate).trim(),
        transactionId: String(transactionId).trim(),
        paymentMethod: paymentMethod || 'Bank Transfer',
        screenshotUrl: String(screenshotUrl).trim(),
        screenshotUploadedAt: nowIso,
        paidByAdmin: 'Super Admin',
        adminNotes: adminNotes ? String(adminNotes).trim() : undefined,
      });

      if (!updated) {
        return NextResponse.json({ success: false, message: 'Withdrawal request not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, withdrawal: updated }, { headers: NO_STORE_HEADERS });
    }

    const nextStatus = status || 'Payment Processing';
    if (!ALLOWED_PAYMENT_STATUSES.includes(nextStatus)) {
      return NextResponse.json({ success: false, message: 'Invalid withdrawal status' }, { status: 400 });
    }

    const derivedPaymentStatus =
      paymentStatus ||
      (nextStatus === 'Paid' || nextStatus === 'Completed' || nextStatus === 'Approved'
        ? 'Completed'
        : nextStatus === 'Rejected'
        ? 'Rejected'
        : nextStatus === 'Failed'
        ? 'Failed'
        : nextStatus === 'Payment Processing'
        ? 'Processing'
        : 'Pending');

    const updated = await updateWithdrawalStatus(id, nextStatus, {
      paymentStatus: derivedPaymentStatus,
      screenshotUrl,
      adminNotes,
      transactionId,
    });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Withdrawal not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, withdrawal: updated }, { headers: NO_STORE_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
