import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | Radhesh & Rudresh',
  description:
    'Privacy Policy for Radhesh & Rudresh – Marbles, Tiles & Master Artisans mobile application and web marketplace.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 text-slate-800">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-10 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-pink-600">
            Radhesh &amp; Rudresh Infra Developers Pvt. Ltd.
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Privacy Policy
          </h1>
          <p className="text-xs text-slate-500 mt-1">Last updated: December 11, 2026</p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold text-slate-900">1. Overview</h2>
          <p>
            This Privacy Policy explains how <strong>Radhesh &amp; Rudresh</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;,
            or &ldquo;us&rdquo;) collects, uses, stores, and protects information when you use the{' '}
            <strong>Radhesh &amp; Rudresh</strong> Android application (package{' '}
            <code>com.radheshrudi.app</code>) and website (<code>https://radeshrudresh.com</code>).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold text-slate-900">2. Information We Collect</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Account &amp; Profile Information:</strong> Full name, mobile number, email
              address, role (Customer, Vendor, or Master Artisan/Worker), and optional business/GST
              details for vendors or trade skills for artisans.
            </li>
            <li>
              <strong>Delivery &amp; Site Information:</strong> Construction site or delivery
              address provided when placing marble/tile orders or booking artisans.
            </li>
            <li>
              <strong>Order, Booking &amp; Payment Records:</strong> Material quantities (Sq.ft),
              service booking schedules, and order status updates. Payment transactions are
              processed securely through authorized payment partners.
            </li>
            <li>
              <strong>Device &amp; Notification Tokens:</strong> Push notification tokens (when
              permitted) solely to deliver order, booking, and approval status updates.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold text-slate-900">3. How We Use Your Information</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>To create and verify Customer, Vendor, and Worker accounts.</li>
            <li>To process marble, granite, and tile orders and coordinate site deliveries.</li>
            <li>To connect customers with verified artisans and master masons.</li>
            <li>To send transactional order, booking, and account approval notifications.</li>
            <li>To prevent fraud, unauthorized access, and duplicate accounts.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold text-slate-900">4. Data Sharing &amp; Security</h2>
          <p>
            We do not sell your personal information to third parties. Relevant order and site
            delivery details are shared only with the assigned vendor or artisan to fulfill your
            request. All data transmitted between the app and our servers is encrypted in transit
            using HTTPS/TLS.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold text-slate-900">5. Data Retention &amp; Account Deletion</h2>
          <p>
            You may request access, correction, or deletion of your account and personal data at
            any time by contacting us at{' '}
            <a href="mailto:contact@radheshrudresh.com" className="text-pink-600 underline">
              contact@radheshrudresh.com
            </a>
            .
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h2 className="text-base font-bold text-slate-900">6. Contact Us</h2>
          <p>
            <strong>Radhesh &amp; Rudresh Infra Developers Pvt. Ltd.</strong>
            <br />
            Website: https://radeshrudresh.com
            <br />
            Email: contact@radheshrudresh.com
          </p>
        </section>

        <div className="pt-4 border-t border-slate-200">
          <Link href="/" className="text-xs font-bold text-pink-600 hover:underline">
            ← Back to Radhesh &amp; Rudresh
          </Link>
        </div>
      </div>
    </main>
  );
}
