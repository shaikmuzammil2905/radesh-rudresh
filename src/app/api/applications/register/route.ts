import { NextResponse } from 'next/server';
import {
  saveApplication,
  saveVendor,
  savePartner,
  upsertUserAccount,
  findUserAccountByIdentifier,
  addNotification,
  addAuditLog,
} from '@/lib/db';
import { hashPassword, checkRateLimit } from '@/lib/serverAuth';
import { publishRealtimeEvent } from '@/lib/realtime';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`register:${ip}`, 20, 60_000)) {
      return NextResponse.json(
        { success: false, message: 'Too many registration requests. Please wait a minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const applicantType = String(body.applicantType || body.role || '').toLowerCase() as 'vendor' | 'worker';

    if (applicantType !== 'vendor' && applicantType !== 'worker') {
      return NextResponse.json(
        { success: false, message: 'Invalid applicant type. Must be vendor or worker.' },
        { status: 400 }
      );
    }

    const fullName = String(body.fullName || body.name || body.ownerName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || body.mobile || '').trim();
    const password = String(body.password || '').trim();
    const applicationData = (body.applicationData && typeof body.applicationData === 'object')
      ? body.applicationData
      : body;
    const documentUrls: string[] = Array.isArray(body.documentUrls)
      ? body.documentUrls
      : [body.gstDocUrl, body.tradeDocUrl, body.idProofUrl].filter(Boolean);

    if (!fullName || (!email && !phone) || !password) {
      return NextResponse.json(
        { success: false, message: 'Full name, email or phone, and password are required.' },
        { status: 400 }
      );
    }

    // Verify email and phone uniqueness
    if (email) {
      const existingByEmail = await findUserAccountByIdentifier(email, applicantType);
      if (existingByEmail) {
        return NextResponse.json(
          { success: false, message: 'An account with this email already exists for this role.' },
          { status: 409 }
        );
      }
    }
    if (phone) {
      const existingByPhone = await findUserAccountByIdentifier(phone, applicantType);
      if (existingByPhone) {
        return NextResponse.json(
          { success: false, message: 'An account with this phone number already exists for this role.' },
          { status: 409 }
        );
      }
    }

    const now = new Date().toISOString();
    const applicationId = `${applicantType === 'vendor' ? 'vend' : 'partner'}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const userId = `usr-${applicationId}`;
    const passwordHash = hashPassword(password);

    // 1. Create persistent user_account (inactive / pending until Admin approval)
    await upsertUserAccount({
      id: userId,
      role: applicantType,
      fullName,
      email: email || `${applicationId}@radheshrudresh.com`,
      phone,
      passwordHash,
      status: 'pending',
      isApproved: false,
      applicationId,
      createdAt: now,
      updatedAt: now,
    });

    // 2. Save persistent application in platform_applications
    const application = await saveApplication({
      id: applicationId,
      applicantType,
      fullName,
      email: email || `${applicationId}@radheshrudresh.com`,
      phone,
      applicationData: {
        ...applicationData,
        businessName: applicationData.businessName || applicationData.shopName,
        shopName: applicationData.shopName || applicationData.businessName,
        gstNumber: applicationData.gstNumber,
        city: applicationData.city || 'Hyderabad',
        location: applicationData.location || applicationData.shopAddress || `${applicationData.city || 'Hyderabad'}, TS`,
        category: applicationData.category || applicationData.serviceCategory,
        skill: applicationData.skill || applicationData.specialty,
        experienceYears: Number(applicationData.experienceYears) || 3,
        ratePerDay: Number(applicationData.ratePerDay) || 850,
      },
      documentUrls,
      status: 'pending',
      userId,
      createdAt: now,
      updatedAt: now,
    });

    // 3. Also store in vendors / partners table for seamless compatibility across Admin tabs
    if (applicantType === 'vendor') {
      await saveVendor({
        id: applicationId,
        name: fullName,
        businessName: applicationData.businessName || applicationData.shopName || fullName,
        businessType: applicationData.businessType || 'Proprietorship',
        phone,
        email: email || `${applicationId}@radheshrudresh.com`,
        location: applicationData.shopAddress || applicationData.location || `${applicationData.city || 'Hyderabad'}, TS`,
        city: applicationData.city || 'Hyderabad',
        state: applicationData.state || 'Telangana',
        gstNumber: applicationData.gstNumber || 'Pending',
        kycStatus: 'Pending',
        status: 'Pending',
        productsCount: 0,
        totalSales: 0,
        walletBalance: 0,
        commissionRate: 8,
        joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        kycDocUrl: documentUrls[0],
      });
    } else {
      await savePartner({
        id: applicationId,
        type: applicationData.type === 'Rider' ? 'Rider' : 'Worker',
        name: fullName,
        phone,
        email: email || `${applicationId}@radheshrudresh.com`,
        password: '', // Never store plaintext password in partners list
        city: applicationData.city || 'Hyderabad',
        serviceArea: applicationData.serviceArea || applicationData.city || 'Hyderabad',
        photo: applicationData.photo || '/assets/artisan_1.png',
        idProofUrl: documentUrls[0] || '',
        verified: false,
        isOnline: false,
        status: 'Pending',
        rating: 5.0,
        completedJobs: 0,
        totalEarnings: 0,
        createdAt: now,
        category: applicationData.category || 'Marble Fitter',
        skill: applicationData.skill || applicationData.specialty || 'Tile & Marble Artisan',
        serviceCategory: applicationData.category || applicationData.serviceCategory || 'Marble Fitter',
        ratePerDay: Number(applicationData.ratePerDay) || 850,
        dailyRate: Number(applicationData.ratePerDay) || 850,
        ratePerHour: Number(applicationData.ratePerHour) || 150,
        experienceYears: Number(applicationData.experienceYears) || 3,
        about: applicationData.about || '',
      });
    }

    // 4. Create Admin Notification & Audit Log
    const eventName = applicantType === 'vendor' ? 'vendor.registered' : 'worker.registered';
    const title = applicantType === 'vendor' ? 'New Vendor Application' : 'New Worker Application';
    const message =
      applicantType === 'vendor'
        ? `${applicationData.businessName || fullName} (${phone || email}) submitted KYC for approval.`
        : `${fullName} (${applicationData.category || 'Artisan'}) submitted registration for approval.`;

    await addNotification({
      targetRole: 'admin',
      eventType: eventName,
      title,
      message,
      referenceId: applicationId,
    });

    await addAuditLog(
      applicantType === 'vendor' ? 'VENDOR_REGISTERED' : 'WORKER_REGISTERED',
      `${fullName} (${applicationId}) submitted registration`,
      fullName
    );

    // 5. Publish Real-Time Event
    publishRealtimeEvent({
      event: eventName,
      entityType: applicantType,
      entityId: applicationId,
      status: 'pending',
      userId,
      title,
      message,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Application submitted successfully! Pending Admin approval.',
        applicationId,
        userId,
        status: 'pending',
        application,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error('Unified registration error:', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Unable to submit application' },
      { status: 500 }
    );
  }
}
