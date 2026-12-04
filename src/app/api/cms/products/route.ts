import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getProducts, saveProduct, deleteProduct, savePriceHistory, getPriceHistory, addNotification, addApprovalHistory } from '@/lib/db';
import { calculateTileTotalSqFt } from '@/lib/productSpecs';
import { sendExpoPushNotification } from '@/lib/expoPush';
import { publishRealtimeEvent } from '@/lib/realtime';
import { Product, ProductApprovalStatus } from '@/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ADMIN_TOKEN = 'radhesh-rudresh-authenticated-admin';

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.get('cookie') || '';
  const result: Record<string, string> = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  });
  return result;
}

function isAdminRequest(req: Request): boolean {
  const cookies = parseCookies(req);
  return cookies['rr_admin_token'] === ADMIN_TOKEN;
}

function isPubliclyPublished(p: Product): boolean {
  return p.published === true && (p.approvalStatus === 'Published' || p.approvalStatus === 'Approved');
}

function sanitizeForPublic(p: Product): Product {
  const {
    vendorPrice,
    vendorBasePrice,
    adminFeedback,
    priceHistory,
    commissionPercent,
    commissionAmount,
    ...publicProduct
  } = p;
  const finalPrice = Number(p.adminFinalPrice ?? p.pricePerSqFt);
  return {
    ...publicProduct,
    pricePerSqFt: finalPrice,
    adminFinalPrice: finalPrice,
  };
}

function sanitizeForVendor(p: Product): Product {
  const {
    adminFinalPrice,
    commissionPercent,
    commissionAmount,
    priceHistory,
    ...vendorProduct
  } = p;
  const originalVendorPrice = Number(p.vendorPrice ?? p.vendorBasePrice ?? p.pricePerSqFt);
  return {
    ...vendorProduct,
    vendorPrice: originalVendorPrice,
    vendorBasePrice: originalVendorPrice,
    pricePerSqFt: originalVendorPrice,
  };
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
};

function parseCategorySpecsPayload(
  body: Record<string, any>,
  category: string,
  existing?: Product
): {
  error?: string;
  companyBrand?: string;
  tileSize?: string;
  boxCoverageSqFt?: number;
  availableBoxes?: number;
  piecesPerBox?: number;
  tileType?: string;
  tileQuality?: string;
  material?: string;
  colorDesign?: string;
  shape?: string;
  application?: string[];
  totalPiecesInStock?: number;
  categorySpecs?: Record<string, string | number | string[]>;
  availableStockSqFt: number;
} {
  if (category === 'Tiles') {
    const companyBrand = String(body.companyBrand ?? existing?.companyBrand ?? '').trim();
    const tileSize = String(body.tileSize ?? existing?.tileSize ?? '').trim();
    const tileType = String(body.tileType ?? body.type ?? existing?.tileType ?? existing?.type ?? '').trim();
    const tileQuality = String(body.tileQuality ?? existing?.tileQuality ?? '').trim();
    const material = String(body.material ?? existing?.material ?? '').trim() || undefined;
    const colorDesign = String(body.colorDesign ?? existing?.colorDesign ?? '').trim() || undefined;
    const shape = String(body.shape ?? existing?.shape ?? '').trim() || undefined;
    const application = Array.isArray(body.application)
      ? body.application.map((a: any) => String(a).trim()).filter(Boolean)
      : existing?.application;

    const boxCoverageSqFt = Number(body.boxCoverageSqFt ?? existing?.boxCoverageSqFt);
    const availableBoxes = Number(body.availableBoxes ?? existing?.availableBoxes);
    const piecesPerBox = Number(body.piecesPerBox ?? existing?.piecesPerBox);

    if (!companyBrand) return { error: 'Company / Brand is required for Tiles', availableStockSqFt: 0 };
    if (!tileSize) return { error: 'Tile Size is required for Tiles', availableStockSqFt: 0 };
    if (!Number.isFinite(boxCoverageSqFt) || boxCoverageSqFt <= 0) {
      return { error: '1 Box Coverage (Sq. Ft.) must be greater than 0', availableStockSqFt: 0 };
    }
    if (!Number.isFinite(availableBoxes) || availableBoxes < 0) {
      return { error: 'Available Boxes cannot be negative', availableStockSqFt: 0 };
    }
    if (!Number.isFinite(piecesPerBox) || piecesPerBox <= 0) {
      return { error: 'Pieces Per Box must be greater than 0', availableStockSqFt: 0 };
    }
    if (!tileType) return { error: 'Finish / Surface Type is required for Tiles', availableStockSqFt: 0 };
    if (!tileQuality) return { error: 'Tile Type / Grade is required for Tiles', availableStockSqFt: 0 };

    const totalSqFt = calculateTileTotalSqFt(availableBoxes, boxCoverageSqFt);
    const totalPiecesInStock = Math.round(availableBoxes * piecesPerBox);
    return {
      companyBrand,
      tileSize,
      boxCoverageSqFt,
      availableBoxes,
      piecesPerBox,
      tileType,
      tileQuality,
      material,
      colorDesign,
      shape,
      application,
      totalPiecesInStock,
      categorySpecs: {
        companyBrand,
        tileSize,
        boxCoverageSqFt,
        availableBoxes,
        totalSqFt,
        piecesPerBox,
        totalPiecesInStock,
        tileType,
        tileQuality,
        ...(material ? { material } : {}),
        ...(colorDesign ? { colorDesign } : {}),
        ...(shape ? { shape } : {}),
        ...(application && application.length > 0 ? { application } : {}),
      },
      availableStockSqFt: totalSqFt,
    };
  }

  const rawStock =
    body.availableStockSqFt !== undefined
      ? Number(body.availableStockSqFt)
      : (existing?.availableStockSqFt ?? 1000);
  if (!Number.isFinite(rawStock) || rawStock < 0) {
    return { error: 'Available Stock cannot be negative', availableStockSqFt: 0 };
  }
  return {
    availableStockSqFt: rawStock,
    categorySpecs: body.categorySpecs ?? existing?.categorySpecs,
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const vendorId = searchParams.get('vendorId');
    const approvalStatus = searchParams.get('approvalStatus');
    const published = searchParams.get('published');
    const storefront = searchParams.get('storefront') === 'true';
    const fetchHistory = searchParams.get('history') === 'true';
    const productId = searchParams.get('id');
    const isAdmin = isAdminRequest(req);

    // Price audit history is strictly Admin-only
    if (fetchHistory && productId) {
      if (!isAdmin) {
        return NextResponse.json(
          { success: false, message: 'Forbidden: Admin authorization required to view price history' },
          { status: 403 }
        );
      }
      const history = await getPriceHistory(productId);
      return NextResponse.json({ success: true, history }, { headers: NO_STORE_HEADERS });
    }

    let products = await getProducts();

    // Single product lookup
    if (productId) {
      const single = products.find((p) => p.id === productId);
      if (!single) {
        return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
      }

      if (isAdmin && !storefront) {
        return NextResponse.json({ success: true, product: single }, { headers: NO_STORE_HEADERS });
      }

      if (vendorId && !storefront) {
        if (single.vendorId !== vendorId) {
          return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
        }
        return NextResponse.json(
          { success: true, product: sanitizeForVendor(single) },
          { headers: NO_STORE_HEADERS }
        );
      }

      // Public / Storefront single-product check
      if (!isPubliclyPublished(single)) {
        return NextResponse.json(
          { success: false, message: 'Product is not published' },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { success: true, product: sanitizeForPublic(single) },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Public / Storefront list (also enforced if caller is neither Admin nor Vendor)
    if (storefront || (!isAdmin && !vendorId)) {
      const publishedProducts = products
        .filter(isPubliclyPublished)
        .map(sanitizeForPublic);

      return NextResponse.json(
        { success: true, products: publishedProducts },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Vendor-scoped list: ONLY vendor's own products, NEVER expose adminFinalPrice
    if (vendorId && !isAdmin) {
      const vendorProducts = products
        .filter((p) => p.vendorId === vendorId)
        .map(sanitizeForVendor);

      return NextResponse.json(
        { success: true, products: vendorProducts },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Admin full catalog list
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

    return NextResponse.json(
      { success: true, products: products || [] },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const isAdmin = isAdminRequest(req);
    const cookies = parseCookies(req);
    const vendorId = body.vendorId || cookies['rr_vendor_token'];

    if (!isAdmin && !vendorId) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Please sign in as Vendor or Admin' },
        { status: 401 }
      );
    }

    if (!body.name) {
      return NextResponse.json(
        { success: false, message: 'Product name is required' },
        { status: 400 }
      );
    }

    const isVendorSubmission = !isAdmin || Boolean(body.vendorId && body.action !== 'admin_create');

    // Vendors cannot set adminFinalPrice or publish directly
    if (!isAdmin && (body.adminFinalPrice !== undefined || body.published === true)) {
      return NextResponse.json(
        { success: false, message: 'Forbidden: Vendors cannot set final customer price or publish directly' },
        { status: 403 }
      );
    }

    const submittedPrice = Number(body.vendorPrice ?? body.pricePerSqFt ?? 0);
    if (!Number.isFinite(submittedPrice) || submittedPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Valid positive price is required' },
        { status: 400 }
      );
    }

    const id = body.id || `prod-${Date.now()}`;
    const nowIso = new Date().toISOString();

    let approval: ProductApprovalStatus = 'Pending';
    let isPublished = false;
    let finalAdminPrice = submittedPrice;
    let publishedAt: string | undefined = undefined;

    if (isAdmin && !isVendorSubmission) {
      approval = (body.approvalStatus as ProductApprovalStatus) || 'Published';
      isPublished = body.published !== undefined ? Boolean(body.published) : approval === 'Published';
      finalAdminPrice = Number(body.adminFinalPrice ?? body.pricePerSqFt ?? submittedPrice);
      if (isPublished) {
        publishedAt = nowIso;
      }
    }

    const category = body.category || 'Marble';
    const specResult = parseCategorySpecsPayload(body, category);
    if (specResult.error) {
      return NextResponse.json({ success: false, message: specResult.error }, { status: 400 });
    }

    const commPercent = Number(body.commissionPercent || 8);
    const commAmount = Math.round((finalAdminPrice * commPercent) / 100);

    const product: Product = {
      id,
      vendorId: vendorId || undefined,
      name: body.name,
      category,
      pricePerSqFt: finalAdminPrice,
      adminFinalPrice: finalAdminPrice,
      vendorPrice: submittedPrice,
      vendorBasePrice: submittedPrice,
      rating: Number(body.rating) || 4.8,
      reviewCount: Number(body.reviewCount) || 12,
      stockStatus:
        specResult.availableStockSqFt <= 0 ? 'Out of Stock' : (body.stockStatus || 'In Stock'),
      availableStockSqFt: specResult.availableStockSqFt,
      vendorName: body.vendorName || (isVendorSubmission ? 'Vendor Partner' : 'Radhesh & Rudresh Quarry Division'),
      vendorLocation: body.vendorLocation || 'Hyderabad',
      type: specResult.tileType || body.type || 'Natural Stone',
      finish: body.finish || (category === 'Tiles' ? (specResult.tileType || 'Glazed') : 'Polished High Gloss'),
      thickness: body.thickness || (category === 'Tiles' ? (specResult.tileSize || '') : '18mm - 20mm'),
      usage: body.usage || 'Flooring, Countertops, Wall Cladding',
      companyBrand: specResult.companyBrand,
      tileSize: specResult.tileSize,
      boxCoverageSqFt: specResult.boxCoverageSqFt,
      availableBoxes: specResult.availableBoxes,
      piecesPerBox: specResult.piecesPerBox,
      tileType: specResult.tileType,
      tileQuality: specResult.tileQuality,
      material: specResult.material,
      colorDesign: specResult.colorDesign,
      shape: specResult.shape,
      application: specResult.application,
      totalPiecesInStock: specResult.totalPiecesInStock,
      categorySpecs: specResult.categorySpecs,
      description: body.description || '',
      image: body.image || '/assets/prod_italian_white_grand.png',
      galleryImages:
        Array.isArray(body.galleryImages) && body.galleryImages.length > 0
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
      publishedAt,
      updatedAt: nowIso,
    };

    const saved = await saveProduct(product);

    if (isVendorSubmission) {
      await addNotification({
        targetRole: 'admin',
        eventType: 'product.submitted',
        title: 'New Product Pending Approval',
        message: `${saved.vendorName || 'Vendor'} submitted "${saved.name}" (${saved.category}) for approval.`,
        referenceId: saved.id,
      });
      publishRealtimeEvent({
        event: 'product.submitted',
        entityType: 'product',
        entityId: saved.id,
        status: 'pending',
        title: 'New Product Submitted',
        message: `${saved.vendorName || 'Vendor'} submitted "${saved.name}" for review.`,
      });
    }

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
      revalidatePath('/admin/vendor-requests');
      revalidatePath('/vendor/products');
    } catch {}

    return NextResponse.json({
      success: true,
      product: isAdmin ? saved : sanitizeForVendor(saved),
    });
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

    const isAdmin = isAdminRequest(req);
    const cookies = parseCookies(req);
    const vendorId = body.vendorId || (!isAdmin ? cookies['rr_vendor_token'] : undefined);

    if (!isAdmin && !vendorId) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Admin or Vendor authentication required' },
        { status: 401 }
      );
    }

    const allProducts = await getProducts();
    let existing = allProducts.find((p) => p.id === body.id);
    if (!existing && isAdmin && body.productFallback && body.productFallback.id === body.id) {
      existing = body.productFallback as Product;
    }
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const adminActions = ['approve', 'publish', 'approve_publish', 'reject', 'request_changes', 'update_price'];
    const isVendorRequest = !isAdmin;

    // VENDOR OPERATIONS (strictly isolated from admin pricing & publishing)
    if (isVendorRequest) {
      if (existing.vendorId && existing.vendorId !== vendorId) {
        return NextResponse.json({ success: false, message: 'Forbidden: Unauthorized vendor modification' }, { status: 403 });
      }

      if (
        body.published === true ||
        body.adminFinalPrice !== undefined ||
        (body.action && adminActions.includes(body.action))
      ) {
        return NextResponse.json(
          { success: false, message: 'Forbidden: Vendors cannot publish or alter final customer selling price' },
          { status: 403 }
        );
      }

      // Stock-only quick update from Vendor Inventory
      if (body.stockOnly === true) {
        const nextStock = body.availableStockSqFt !== undefined ? Number(body.availableStockSqFt) : existing.availableStockSqFt;
        const updatedStockProduct: Product = {
          ...existing,
          availableStockSqFt: nextStock,
          stockStatus: nextStock <= 0 ? 'Out of Stock' : 'In Stock',
          updatedAt: nowIso,
        };
        const saved = await saveProduct(updatedStockProduct);
        return NextResponse.json({ success: true, product: sanitizeForVendor(saved) });
      }

      const prevVPrice = existing.vendorPrice ?? existing.vendorBasePrice ?? existing.pricePerSqFt;
      const newVPrice =
        existing.published || existing.approvalStatus === 'Published'
          ? prevVPrice
          : body.vendorPrice !== undefined
          ? Number(body.vendorPrice)
          : prevVPrice;

      if (!Number.isFinite(newVPrice) || newVPrice <= 0) {
        return NextResponse.json({ success: false, message: 'Valid positive price is required' }, { status: 400 });
      }

      const nextCategory = body.category || existing.category;
      const specResult = parseCategorySpecsPayload(body, nextCategory, existing);
      if (specResult.error) {
        return NextResponse.json({ success: false, message: specResult.error }, { status: 400 });
      }

      const newStatus: ProductApprovalStatus =
        existing.approvalStatus === 'Changes Requested' || existing.approvalStatus === 'Rejected'
          ? 'Pending'
          : (existing.approvalStatus || 'Pending');

      const updatedVendorProduct: Product = {
        ...existing,
        name: body.name || existing.name,
        category: nextCategory,
        description: body.description !== undefined ? body.description : existing.description,
        image: body.image || existing.image,
        galleryImages: body.galleryImages || existing.galleryImages,
        type: specResult.tileType || body.type || existing.type,
        finish: body.finish || (nextCategory === 'Tiles' ? (specResult.tileType || existing.finish) : existing.finish),
        thickness: body.thickness || (nextCategory === 'Tiles' ? (specResult.tileSize || existing.thickness) : existing.thickness),
        usage: body.usage || existing.usage,
        companyBrand: nextCategory === 'Tiles' ? specResult.companyBrand : undefined,
        tileSize: nextCategory === 'Tiles' ? specResult.tileSize : undefined,
        boxCoverageSqFt: nextCategory === 'Tiles' ? specResult.boxCoverageSqFt : undefined,
        availableBoxes: nextCategory === 'Tiles' ? specResult.availableBoxes : undefined,
        piecesPerBox: nextCategory === 'Tiles' ? specResult.piecesPerBox : undefined,
        tileType: nextCategory === 'Tiles' ? specResult.tileType : undefined,
        tileQuality: nextCategory === 'Tiles' ? specResult.tileQuality : undefined,
        material: nextCategory === 'Tiles' ? specResult.material : undefined,
        colorDesign: nextCategory === 'Tiles' ? specResult.colorDesign : undefined,
        shape: nextCategory === 'Tiles' ? specResult.shape : undefined,
        application: nextCategory === 'Tiles' ? specResult.application : undefined,
        totalPiecesInStock: nextCategory === 'Tiles' ? specResult.totalPiecesInStock : undefined,
        categorySpecs: specResult.categorySpecs,
        availableStockSqFt: specResult.availableStockSqFt,
        stockStatus: specResult.availableStockSqFt > 0 ? 'In Stock' : 'Out of Stock',
        vendorPrice: newVPrice,
        vendorBasePrice: newVPrice,
        // Preserve adminFinalPrice untouched
        adminFinalPrice: existing.adminFinalPrice ?? existing.pricePerSqFt,
        pricePerSqFt: existing.adminFinalPrice ?? existing.pricePerSqFt,
        approvalStatus: newStatus,
        published: false,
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
          prevAdminFinalPrice: existing.adminFinalPrice ?? existing.pricePerSqFt,
          newAdminFinalPrice: existing.adminFinalPrice ?? existing.pricePerSqFt,
          changedBy: 'Vendor',
          changedByName: existing.vendorName || 'Vendor',
          changeReason: body.changeReason || 'Vendor updated submitted price',
          createdAt: nowIso,
        });
      }

      try {
        revalidatePath('/');
        revalidatePath('/admin/approvals');
        revalidatePath('/admin/vendor-requests');
        revalidatePath('/vendor/products');
      } catch {}

      return NextResponse.json({ success: true, product: sanitizeForVendor(saved) });
    }

    // ADMIN OPERATIONS (Approval, Final Price Modification, Publishing, Reject, Change Request)
    const action = body.action as string | undefined;
    const prevAdminPrice = Number(existing.adminFinalPrice ?? existing.pricePerSqFt);
    const rawAdminPrice =
      body.adminFinalPrice !== undefined
        ? Number(String(body.adminFinalPrice).replace(/,/g, '').trim())
        : body.pricePerSqFt !== undefined
        ? Number(String(body.pricePerSqFt).replace(/,/g, '').trim())
        : prevAdminPrice;
    const newAdminPrice = Math.round(rawAdminPrice * 100) / 100;

    // Never overwrite vendor's original submitted price
    const vendorPrice = Number(existing.vendorPrice ?? existing.vendorBasePrice ?? existing.pricePerSqFt);

    if (
      (action === 'publish' || action === 'approve_publish' || action === 'approve' || action === 'update_price') &&
      (!Number.isFinite(newAdminPrice) || newAdminPrice <= 0 || newAdminPrice > 10000000)
    ) {
      return NextResponse.json(
        { success: false, message: 'Valid positive Final Customer Selling Price (up to ₹1,00,00,000) is required' },
        { status: 400 }
      );
    }

    let nextApprovalStatus: ProductApprovalStatus = existing.approvalStatus || 'Pending';
    let nextPublished: boolean = Boolean(existing.published);
    let reviewedAt: string | null | undefined = existing.reviewedAt;
    let publishedAt: string | null | undefined = existing.publishedAt;
    let adminFeedback: string | null | undefined = existing.adminFeedback;

    if (action === 'publish' || action === 'approve_publish') {
      nextApprovalStatus = 'Published';
      nextPublished = true;
      reviewedAt = nowIso;
      publishedAt = existing.publishedAt || nowIso;
      adminFeedback = undefined;
    } else if (action === 'approve') {
      nextApprovalStatus = 'Approved';
      nextPublished = false; // Held hidden until explicitly published
      reviewedAt = nowIso;
    } else if (action === 'update_price') {
      // Update final customer price while preserving current approval/publish status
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
      if (body.approvalStatus) nextApprovalStatus = body.approvalStatus;
      if (body.published !== undefined) nextPublished = Boolean(body.published);
      if (body.adminFeedback !== undefined) adminFeedback = body.adminFeedback;
      if (nextPublished && nextApprovalStatus === 'Approved') {
        nextApprovalStatus = 'Published';
        publishedAt = existing.publishedAt || nowIso;
      }
    }

    const commPercent =
      body.commissionPercent !== undefined ? Number(body.commissionPercent) : (existing.commissionPercent || 8);
    const commAmount = Math.round((newAdminPrice * commPercent) / 100);

    const nextAdminCategory = body.category || existing.category;
    const nextBoxCoverage =
      body.boxCoverageSqFt !== undefined ? Number(body.boxCoverageSqFt) : existing.boxCoverageSqFt;
    const nextAvailableBoxes =
      body.availableBoxes !== undefined ? Number(body.availableBoxes) : existing.availableBoxes;
    const nextAdminStock =
      nextAdminCategory === 'Tiles' && nextBoxCoverage !== undefined && nextAvailableBoxes !== undefined
        ? calculateTileTotalSqFt(nextAvailableBoxes, nextBoxCoverage)
        : body.availableStockSqFt !== undefined
        ? Number(body.availableStockSqFt)
        : existing.availableStockSqFt;

    const updatedProduct: Product = {
      ...existing,
      name: body.name || existing.name,
      category: nextAdminCategory,
      description: body.description !== undefined ? body.description : existing.description,
      image: body.image || existing.image,
      galleryImages: body.galleryImages || existing.galleryImages,
      type: body.tileType || body.type || existing.type,
      finish: body.finish || existing.finish,
      thickness: body.thickness || existing.thickness,
      usage: body.usage || existing.usage,
      companyBrand: body.companyBrand !== undefined ? body.companyBrand : existing.companyBrand,
      tileSize: body.tileSize !== undefined ? body.tileSize : existing.tileSize,
      boxCoverageSqFt: nextBoxCoverage,
      availableBoxes: nextAvailableBoxes,
      piecesPerBox: body.piecesPerBox !== undefined ? Number(body.piecesPerBox) : existing.piecesPerBox,
      tileType: body.tileType !== undefined ? body.tileType : existing.tileType,
      tileQuality: body.tileQuality !== undefined ? body.tileQuality : existing.tileQuality,
      material: body.material !== undefined ? body.material : existing.material,
      colorDesign: body.colorDesign !== undefined ? body.colorDesign : existing.colorDesign,
      shape: body.shape !== undefined ? body.shape : existing.shape,
      application: body.application !== undefined ? body.application : existing.application,
      totalPiecesInStock:
        nextAdminCategory === 'Tiles' && nextAvailableBoxes !== undefined && (body.piecesPerBox !== undefined || existing.piecesPerBox !== undefined)
          ? Math.round(nextAvailableBoxes * Number(body.piecesPerBox ?? existing.piecesPerBox))
          : existing.totalPiecesInStock,
      categorySpecs: body.categorySpecs !== undefined ? body.categorySpecs : existing.categorySpecs,
      pricePerSqFt: newAdminPrice,
      adminFinalPrice: newAdminPrice,
      vendorPrice: vendorPrice,
      vendorBasePrice: vendorPrice,
      commissionPercent: commPercent,
      commissionAmount: commAmount,
      availableStockSqFt: nextAdminStock,
      stockStatus: body.stockStatus || (nextAdminStock <= 0 ? 'Out of Stock' : existing.stockStatus),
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
      revalidatePath('/admin/vendor-requests');
      revalidatePath('/vendor/products');
    } catch {}

    if (action === 'publish' || action === 'approve_publish' || action === 'approve') {
      await addApprovalHistory({
        applicationId: saved.id,
        entityType: 'product',
        adminId: 'admin-super-1',
        adminName: 'Super Admin',
        action: 'approved',
      });
      await addNotification({
        targetRole: 'vendor',
        targetUserId: saved.vendorId,
        eventType: 'product.approved',
        title: 'Product Approved!',
        message: `Your product "${saved.name}" has been approved and published.`,
        referenceId: saved.id,
      });
      publishRealtimeEvent({
        event: 'product.approved',
        entityType: 'product',
        entityId: saved.id,
        status: 'approved',
        title: 'Product Approved',
        message: `"${saved.name}" was approved.`,
      });
      if (action === 'publish' || action === 'approve_publish') {
        sendExpoPushNotification({
          title: 'New Product Live!',
          body: `${saved.name} (${saved.category}) is now available at ₹${saved.adminFinalPrice}/Sq.Ft.`,
          type: 'offer',
          data: { referenceId: saved.id },
        }).catch(() => {});
      }
    } else if (action === 'reject') {
      await addApprovalHistory({
        applicationId: saved.id,
        entityType: 'product',
        adminId: 'admin-super-1',
        adminName: 'Super Admin',
        action: 'rejected',
        reason: saved.adminFeedback || undefined,
      });
      await addNotification({
        targetRole: 'vendor',
        targetUserId: saved.vendorId,
        eventType: 'product.rejected',
        title: 'Product Rejected',
        message: saved.adminFeedback || `"${saved.name}" was rejected.`,
        referenceId: saved.id,
      });
      publishRealtimeEvent({
        event: 'product.rejected',
        entityType: 'product',
        entityId: saved.id,
        status: 'rejected',
        title: 'Product Rejected',
        message: `"${saved.name}" was rejected.`,
      });
    } else if (action === 'request_changes') {
      await addApprovalHistory({
        applicationId: saved.id,
        entityType: 'product',
        adminId: 'admin-super-1',
        adminName: 'Super Admin',
        action: 'changes_requested',
        reason: saved.adminFeedback || undefined,
      });
      await addNotification({
        targetRole: 'vendor',
        targetUserId: saved.vendorId,
        eventType: 'product.changes_requested',
        title: 'Product Changes Requested',
        message: saved.adminFeedback || `Changes requested on "${saved.name}".`,
        referenceId: saved.id,
      });
      publishRealtimeEvent({
        event: 'product.changes_requested',
        entityType: 'product',
        entityId: saved.id,
        status: 'changes_requested',
        title: 'Product Changes Requested',
        message: `Changes requested on "${saved.name}".`,
      });
    }

    return NextResponse.json({ success: true, product: saved });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const isAdmin = isAdminRequest(req);
    const cookies = parseCookies(req);
    const vendorId = searchParams.get('vendorId') || (!isAdmin ? cookies['rr_vendor_token'] : null);

    if (!id) {
      return NextResponse.json({ success: false, message: 'Product ID required' }, { status: 400 });
    }

    if (!isAdmin && !vendorId) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (!isAdmin && vendorId) {
      const allProducts = await getProducts();
      const existing = allProducts.find((p) => p.id === id);
      if (existing && existing.vendorId && existing.vendorId !== vendorId) {
        return NextResponse.json({ success: false, message: 'Forbidden: Unauthorized vendor deletion' }, { status: 403 });
      }
    }

    const ok = await deleteProduct(id);
    try {
      revalidatePath('/');
      revalidatePath('/admin/products');
      revalidatePath('/admin/approvals');
      revalidatePath('/admin/vendor-requests');
      revalidatePath('/vendor/products');
    } catch {}
    return NextResponse.json({ success: ok });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message }, { status: 500 });
  }
}
