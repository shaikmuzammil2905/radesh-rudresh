import { NextResponse } from 'next/server';
import { getPayments } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const payments = await getPayments();
  return NextResponse.json({ success: true, payments });
}
