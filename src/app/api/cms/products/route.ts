import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getProducts, saveProduct, deleteProduct, savePriceHistory, getPriceHistory } from '@/lib/db';
import { Product, ProductApprovalStatus, ProductPriceHistory } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const vendorId = searchParams.get('vendorId');
    const approvalStatus = searchParams.get('approvalStatus');
    const published = searchParams.get('published');
    const storefront = searchParams.get('storefront') === 'true';
    const fetchHistory = searchParams.get('history') === 'true';
    const productId = searchParams.get('id');

    if (fetchHistory && productId) {
      const history = await getPriceHistory(productId);
      return NextResponse.json({ success: true, history });
    }

    let products = await getProducts();

    if (productId) {
      const single = products.find((p) => p.id === productId);
      if (!single) {
        return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
      }
      // If customer storefront is requesting single product by ID, block if not published
      if (storefront && (single.published === false || (single.approvalStatus !== 'Published' && single.approvalStatus !== 'Approved'))) {
        return NextResponse.json({ success: false, message: 'Product not published' }, { status: 403 });
      }
      // Strip internal vendor price on storefront
      if (storefront) {
        const { vendorPrice, vendorBasePrice, ...safeProduct } = single;
        return NextResponse.json({ success: true, product: safeProduct });
      }
      return NextResponse.json({ success: true, product: single });
    }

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
      // PHASE 5: User Panel MUST ONLY show published products.
      // Vendor price is strictly stripped so public users never see vendor's internal quoted cost.
      const publishedProducts = products
        .filter((p) => p.published === true && (p.approvalStatus === 'Published' || p.approvalStatus === 'Approved'))
        .map((p) => {
          const { vendorPrice, vendorBasePrice, ...publicProduct } = p;
          return {
            ...publicProduct,
            pricePerSqFt: p.adminFinalPrice || p.pricePerSqFt,
          };
        });

      return NextResponse.json(
        { success: true, products: publishedProducts },
        {
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
        }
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
    if (!body.name) {
      return NextResponse.json(
        { success: false, message: 'Product name is required' },
        { status: 400 }
      );
    }

    const isVendorSubmission = Boolean(body.vendorId);
    const submittedPrice = Number(body.vendorPrice || body.pricePerSqFt || 0);

    if (submittedPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Valid price is required' },
        { status: 400 }
      );
    }

    const id = body.id || `prod-${Date.now()}`;
    const nowIso = new Date().toISOString();

    // Default status for vendor submission is ALWAYS PENDING and UNPUBLISHED
    let approval: ProductApprovalStatus = 'Pending';
    let isPublished = false;
    let finalAdminPrice = submittedPrice;

    if (!isVendorSubmission) {
      // Admin Direct Creation
      approval = (body.approvalStatus as ProductApprovalStatus) || 'Published';
      isPublished = body.published !== undefined ? Boolean(body.published) : approval === 'Published';
      finalAdminPrice = Number(body.adminFinalPrice || body.pricePerSqFt || submittedPrice);
    }

    const commPercent = Number(body.commissionPercent || 8);
    const commAmount = Math.round((finalAdminPrice * commPercent) / 100);

    const product: Product = {
      id,
      vendorId: body.vendorId || undefined,
      name: body.name,
      category: body.category || 'Marble',
      pricePerSqFt: finalAdminPrice,
      adminFinalPrice: finalAdminPrice,
      vendorPrice: submittedPrice,
      vendorBasePrice: submittedPrice,
      rating: Number(body.rating) || 4.8,
      reviewCount: Number(body.reviewCount) || 12,
      stockStatus: body.stockStatus || 'In Stock',
      availableStockSqFt: Number(body.availableStockSqFt) || 1000,
      vendorName: body.vendorName || (isVendorSubmission ? 'Vendor Partner' : 'Radhesh & Rudresh Quarry Division'),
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
      commissionPercent: commPercent,
      commissionAmount: commAmount,
      approvalStatus: approval,
      published: isPublished,
      adminFeedback: body.adminFeedback || undefined,
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    const saved = await saveProduct(product);

    // Record initial price audit
    await savePriceHistory({
      id: `ph-${Date.now()}`,
      productId: id,
      newVendorPrice: submittedPrice,
      newAdminFinalPrice: finalAdminPrice,
      changedBy: isVendorSubmission ? 'Vendor' : 'Admin',
      changedByName: isVendorSubmission ? (body.vendorName || 'Vendor') : 'Super Admin',
      changeReason: isVendorSubmission ? 'Initial Vendor Price Submission' : 'Initial Admin Catalog Creation',
      createdAt: nowIso,
    });

    try {
      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/admin/approvals');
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

    const nowIso = new Date().toISOString();
    const isVendorRequest = Boolean(body.vendorId);

    // SECURITY: If vendor is editing:
    if (isVendorRequest) {
      // 1. Verify vendor owns this product
      if (existing.vendorId && existing.vendorId !== body.vendorId) {
        return NextResponse.json({ success: false, message: 'Unauthorized vendor modification' }, { status: 403 });
      }

      // 2. Vendor cannot publish directly or modify admin_final_price
      if (body.published === true || body.adminFinalPrice !== undefined) {
        return NextResponse.json({ success: false, message: 'Vendors cannot publish or alter final customer selling price directly' }, { status: 403 });
      }

      const prevVPrice = existing.vendorPrice || existing.pricePerSqFt;
      const newVPrice = body.vendorPrice !== undefined ? Number(body.vendorPrice) : prevVPrice;

      // Resubmission from "Changes Requested" or "Rejected" moves status back to Pending
      const newStatus: ProductApprovalStatus =
        existing.approvalStatus === 'Changes Requested' || existing.approvalStatus === 'Rejected'
          ? 'Pending'
          : (existing.approvalStatus || 'Pending');

      const updatedVendorProduct: Product = {
        ...existing,
        name: body.name || existing.name,
        category: body.category || existing.category,
        description: body.description !== undefined ? body.description : existing.description,
        image: body.image || existing.image,
        galleryImages: body.galleryImages || existing.galleryImages,
        availableStockSqFt: body.availableStockSqFt !== undefined ? Number(body.availableStockSqFt) : existing.availableStockSqFt,
        stockStatus: body.availableStockSqFt !== undefined
          ? (Number(body.availableStockSqFt) > 0 ? 'In Stock' : 'Out of Stock')
          : existing.stockStatus,
        vendorPrice: newVPrice,
        vendorBasePrice: newVPrice,
        approvalStatus: newStatus,
        published: false, // Must be reviewed by Admin before going live
        submittedAt: nowIso,
        updatedAt: nowIso,
      };

      const saved = await saveProduct(updatedVendorProduct);

      if (newVPrice !== prevVPrice) {
        await savePriceHistory({
          id: `ph-${Date.now()}`,
          productId: existing.id,
          prevVendorPrice: prevVPrice,
          newVendorPrice: newVPrice,
          prevAdminFinalPrice: existing.adminFinalPrice || existing.pricePerSqFt,
          newAdminFinalPrice: existing.adminFinalPrice || existing.pricePerSqFt,
          changedBy: 'Vendor',
          changedByName: existing.vendorName || 'Vendor',
          changeReason: body.changeReason || 'Vendor updated submitted price',
          createdAt: nowIso,
        });
      }

      try {
        revalidatePath('/');
        revalidatePath('/admin/approvals');
        revalidatePath('/vendor/products');
      } catch {}

      return NextResponse.json({ success: true, product: saved });
    }

    // ADMIN OPERATIONS (Approval, Final Price Modification, Publishing, Reject, Change Request)
    const action = body.action; // 'approve' | 'publish' | 'reject' | 'request_changes' | 'update_price'
    const prevAdminPrice = existing.adminFinalPrice || existing.pricePerSqFt;
    const newAdminPrice = body.adminFinalPrice !== undefined ? Number(body.adminFinalPrice) : prevAdminPrice;
    const vendorPrice = existing.vendorPrice !== undefined ? existing.vendorPrice : (body.vendorPrice !== undefined ? Number(body.vendorPrice) : existing.pricePerSqFt);

    let nextApprovalStatus: ProductApprovalStatus = existing.approvalStatus || 'Pending';
    let nextPublished: boolean = existing.published || false;
    let reviewedAt: string | null | undefined = existing.reviewedAt;
    let publishedAt: string | null | undefined = existing.publishedAt;
    let adminFeedback: string | null | undefined = existing.adminFeedback;

    if (action === 'publish' || action === 'approve_publish') {
      nextApprovalStatus = 'Published';
      nextPublished = true;
      reviewedAt = nowIso;
      publishedAt = nowIso;
      adminFeedback = undefined;
    } else if (action === 'approve') {
      nextApprovalStatus = 'Approved';
      nextPublished = false; // Kept hidden until explicitly published
      reviewedAt = nowIso;
    } else if (action === 'reject') {
      nextApprovalStatus = 'Rejected';
      nextPublished = false;
      reviewedAt = nowIso;
      adminFeedback = body.adminFeedback || 'Product did not meet platform guidelines.';
    } else if (action === 'request_changes') {
      nextApprovalStatus = 'Changes Requested';
      nextPublished = false;
      reviewedAt = nowIso;
      adminFeedback = body.adminFeedback || 'Please update pricing or specifications.';
    } else {
      // General admin update
      if (body.approvalStatus) nextApprovalStatus = body.approvalStatus;
      if (body.published !== undefined) nextPublished = Boolean(body.published);
      if (body.adminFeedback !== undefined) adminFeedback = body.adminFeedback;
    }

    const updatedProduct: Product = {
      ...existing,
      name: body.name || existing.name,
      category: body.category || existing.category,
      pricePerSqFt: newAdminPrice,
      adminFinalPrice: newAdminPrice,
      vendorPrice: vendorPrice,
      vendorBasePrice: vendorPrice,
      availableStockSqFt: body.availableStockSqFt !== undefined ? Number(body.availableStockSqFt) : existing.availableStockSqFt,
      stockStatus: body.stockStatus || existing.stockStatus,
      approvalStatus: nextApprovalStatus,
      published: nextPublished,
      adminFeedback,
      reviewedAt,
      publishedAt,
      updatedAt: nowIso,
      featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
      bestSeller: body.bestSeller !== undefined ? Boolean(body.bestSeller) : existing.bestSeller,
    };

    const saved = await saveProduct(updatedProduct);

    // Audit price changes
    if (newAdminPrice !== prevAdminPrice) {
      await savePriceHistory({
        id: `ph-${Date.now()}`,
        productId: existing.id,
        prevVendorPrice: vendorPrice,
        newVendorPrice: vendorPrice,
        prevAdminFinalPrice: prevAdminPrice,
        newAdminFinalPrice: newAdminPrice,
        changedBy: 'Admin',
        changedByName: 'Super Admin',
        changeReason: body.changeReason || `Admin set final price to ₹${newAdminPrice} (${action || 'price update'})`,
        createdAt: nowIso,
      });
    }

    try {
      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/admin/approvals');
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
      revalidatePath('/admin/approvals');
      revalidatePath('/vendor/products');
    } catch {}
    return NextResponse.json({ success: ok });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
