import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getProducts, saveProduct, deleteProduct } from '@/lib/db';
import { Product } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const vendorId = searchParams.get('vendorId');
    const approvalStatus = searchParams.get('approvalStatus');
    const published = searchParams.get('published');
    const storefront = searchParams.get('storefront') === 'true';

    let products = await getProducts();

    if (vendorId) {
      products = products.filter((p) => p.vendorId === vendorId);
    }

    if (approvalStatus) {
      products = products.filter((p) => p.approvalStatus === approvalStatus);
    }

    if (published !== null) {
      const isPub = published === 'true';
      products = products.filter((p) => (p.published !== undefined ? p.published === isPub : isPub));
    }

    if (storefront) {
      products = products.filter(
        (p) => (p.approvalStatus === undefined || p.approvalStatus === 'Approved') && p.published !== false
      );
    }

    return NextResponse.json(
      { success: true, products: products || [] },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || !body.pricePerSqFt) {
      return NextResponse.json(
        { success: false, message: 'Product name and price per sq.ft are required' },
        { status: 400 }
      );
    }

    const price = Number(body.pricePerSqFt);
    const commPercent = Number(body.commissionPercent || 8);
    const commAmount = Math.round((price * commPercent) / 100);

    const isVendorSubmission = Boolean(body.vendorId);
    const approval = body.approvalStatus || (isVendorSubmission ? 'Pending' : 'Approved');
    const isPublished = body.published !== undefined ? Boolean(body.published) : approval === 'Approved';

    const product: Product = {
      id: body.id || `prod-${Date.now()}`,
      vendorId: body.vendorId || undefined,
      name: body.name,
      category: body.category || 'Marble',
      pricePerSqFt: price,
      rating: Number(body.rating) || 4.8,
      reviewCount: Number(body.reviewCount) || 12,
      stockStatus: body.stockStatus || 'In Stock',
      availableStockSqFt: Number(body.availableStockSqFt) || 1000,
      vendorName: body.vendorName || 'Radhesh & Rudresh Quarry Division',
      vendorLocation: body.vendorLocation || 'Hyderabad',
      type: body.type || 'Natural Stone',
      finish: body.finish || 'Polished High Gloss',
      thickness: body.thickness || '18mm - 20mm',
      usage: body.usage || 'Flooring, Countertops, Wall Cladding',
      description: body.description || '',
      image: body.image || '/assets/prod_italian_white_grand.png',
      galleryImages: Array.isArray(body.galleryImages) && body.galleryImages.length > 0
        ? body.galleryImages
        : [body.image || '/assets/prod_italian_white_grand.png'],
      featured: Boolean(body.featured),
      bestSeller: Boolean(body.bestSeller),
      vendorBasePrice: Number(body.vendorBasePrice || price),
      commissionPercent: commPercent,
      commissionAmount: commAmount,
      approvalStatus: approval,
      published: isPublished,
    };

    const saved = await saveProduct(product);
    try {
      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/vendor/products');
    } catch {}

    return NextResponse.json({ success: true, product: saved });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, message: 'Product ID required' }, { status: 400 });
    }

    const allProducts = await getProducts();
    const existing = allProducts.find((p) => p.id === body.id);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    // Verify vendor ownership if vendorId is passed
    if (body.vendorId && existing.vendorId && existing.vendorId !== body.vendorId) {
      return NextResponse.json({ success: false, message: 'Unauthorized vendor modification' }, { status: 403 });
    }

    const updated: Product = {
      ...existing,
      ...(body.name && { name: body.name }),
      ...(body.pricePerSqFt !== undefined && { pricePerSqFt: Number(body.pricePerSqFt) }),
      ...(body.availableStockSqFt !== undefined && {
        availableStockSqFt: Number(body.availableStockSqFt),
        stockStatus: Number(body.availableStockSqFt) > 0 ? 'In Stock' : 'Out of Stock',
      }),
      ...(body.stockStatus && { stockStatus: body.stockStatus }),
      ...(body.approvalStatus && { approvalStatus: body.approvalStatus }),
      ...(body.published !== undefined && { published: Boolean(body.published) }),
      ...(body.featured !== undefined && { featured: Boolean(body.featured) }),
      ...(body.bestSeller !== undefined && { bestSeller: Boolean(body.bestSeller) }),
    };

    const saved = await saveProduct(updated);
    try {
      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/vendor/products');
    } catch {}

    return NextResponse.json({ success: true, product: saved });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const vendorId = searchParams.get('vendorId');

    if (!id) {
      return NextResponse.json({ success: false, message: 'Product ID required' }, { status: 400 });
    }

    if (vendorId) {
      const allProducts = await getProducts();
      const existing = allProducts.find((p) => p.id === id);
      if (existing && existing.vendorId && existing.vendorId !== vendorId) {
        return NextResponse.json({ success: false, message: 'Unauthorized vendor deletion' }, { status: 403 });
      }
    }

    const ok = await deleteProduct(id);
    try {
      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/vendor/products');
    } catch {}
    return NextResponse.json({ success: ok });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
