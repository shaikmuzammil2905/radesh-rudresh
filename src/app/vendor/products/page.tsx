'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Package,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  Upload,
  Clock,
  Check,
  XCircle,
  HelpCircle,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  Info,
  Maximize2,
  Box,
  List,
  Image as ImageIcon,
  Eye,
  Ruler,
  Layers,
} from 'lucide-react';
import { Product, ProductApprovalStatus, ProductSpecConfig } from '@/types';
import {
  DEFAULT_PRODUCT_SPEC_CONFIG,
  getMergedProductSpecConfig,
  calculateTileTotalSqFt,
  STONE_TYPE_OPTIONS,
  STONE_FINISH_OPTIONS,
  STONE_THICKNESS_OPTIONS,
  TILE_SIZE_PRESETS,
  TILE_MATERIAL_OPTIONS,
  TILE_COLOR_DESIGN_OPTIONS,
  TILE_THICKNESS_OPTIONS,
  TILE_SHAPE_OPTIONS,
  TILE_APPLICATION_OPTIONS,
} from '@/lib/productSpecs';

interface VendorProductItem {
  id: string;
  name: string;
  category: string;
  vendorPrice: number;
  priceFormatted: string;
  unit: string;
  stock: number;
  image: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  approvalStatus: ProductApprovalStatus;
  published: boolean;
  adminFeedback?: string;
  submittedAt?: string;
  description?: string;
  type?: string;
  finish?: string;
  thickness?: string;
  usage?: string;
  galleryImages?: string[];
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
}

type TabType = 'All' | 'Published' | 'Pending' | 'Changes Requested' | 'Rejected';

export default function VendorProductsPage() {
  const [vendorSession, setVendorSession] = useState<{ id: string; businessName?: string; name?: string }>({
    id: 'vend-1',
    businessName: 'Rudresh Stores',
  });
  const [activeTab, setActiveTab] = useState<TabType>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<VendorProductItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [products, setProducts] = useState<VendorProductItem[]>([]);

  // Form states for adding / editing
  const [specConfig, setSpecConfig] = useState<ProductSpecConfig>(DEFAULT_PRODUCT_SPEC_CONFIG);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Marble');
  const [formPrice, setFormPrice] = useState('350');
  const [formUnit, setFormUnit] = useState('/ Sq.ft');
  const [formStock, setFormStock] = useState('1000');
  const [formImage, setFormImage] = useState('/assets/prod_italian_white_grand.png');
  const [formGalleryImages, setFormGalleryImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [formType, setFormType] = useState('Natural Stone');
  const [formFinish, setFormFinish] = useState('Mirror Polished');
  const [formThickness, setFormThickness] = useState('18mm');
  const [formUsage, setFormUsage] = useState('Flooring, Countertops, Wall Cladding');
  const [formDescription, setFormDescription] = useState('');

  // Tile-specific form states
  const [tileBrandSelect, setTileBrandSelect] = useState('');
  const [tileBrandCustom, setTileBrandCustom] = useState('');
  const [tileSizeSelect, setTileSizeSelect] = useState('');
  const [tileSizeCustom, setTileSizeCustom] = useState('');
  const [tileBoxCoverage, setTileBoxCoverage] = useState('16');
  const [tileAvailableBoxes, setTileAvailableBoxes] = useState('20');
  const [tilePiecesPerBox, setTilePiecesPerBox] = useState('4');
  const [tileTypeSelect, setTileTypeSelect] = useState('');
  const [tileTypeCustom, setTileTypeCustom] = useState('');
  const [tileQualitySelect, setTileQualitySelect] = useState('');
  const [tileQualityCustom, setTileQualityCustom] = useState('');
  const [tileMaterialSelect, setTileMaterialSelect] = useState('Vitrified');
  const [tileColorDesignSelect, setTileColorDesignSelect] = useState('Marble');
  const [tileThicknessSelect, setTileThicknessSelect] = useState('9 mm');
  const [tileShapeSelect, setTileShapeSelect] = useState('Square');
  const [tileApplication, setTileApplication] = useState<string[]>(['Floor', 'Wall']);
  const [isDraggingImages, setIsDraggingImages] = useState(false);

  // Preset gallery images for quick selection
  const presetImages = [
    { label: 'Italian White', src: '/assets/prod_italian_white_grand.png' },
    { label: 'Black Galaxy', src: '/assets/prod_black_galaxy_grand.png' },
    { label: 'Crema Marfil', src: '/assets/prod_crema_marfil_grand.png' },
    { label: 'Statuario', src: '/assets/prod_statuario_grand.png' },
    { label: 'Travertine', src: '/assets/prod_beige_travertine.jpg' },
    { label: 'Cement', src: '/assets/prod_cement.svg' },
    { label: 'TMT Steel', src: '/assets/prod_steel.svg' },
    { label: 'Red Bricks', src: '/assets/prod_bricks.svg' },
    { label: 'Sand', src: '/assets/prod_sand.svg' },
  ];

  const categories = [
    { label: 'Marble', value: 'Marble' },
    { label: 'Granite', value: 'Granite' },
    { label: 'Tiles', value: 'Tiles' },
    { label: 'Quartz', value: 'Quartz' },
    { label: 'Natural Stone', value: 'Natural Stone' },
    { label: 'Bathroom Collection', value: 'Bathroom Collection' },
    { label: 'Kitchen Collection', value: 'Kitchen Collection' },
  ];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadProducts = async (vendorId: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/cms/products?vendorId=${vendorId}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.products) && data.products.length > 0) {
        const mapped: VendorProductItem[] = data.products.map((p: Product) => {
          const stock = p.availableStockSqFt || 0;
          const vPrice = p.vendorPrice || p.pricePerSqFt;
          return {
            id: p.id,
            name: p.name,
            category: p.category || 'Marble & Stone',
            vendorPrice: vPrice,
            priceFormatted: `₹ ${vPrice.toLocaleString('en-IN')}`,
            unit: p.thickness ? `/ Sq.ft` : '/ Unit',
            stock,
            image: p.image || '/assets/prod_italian_white_grand.png',
            status: stock <= 0 ? 'Out of Stock' : stock < 50 ? 'Low Stock' : 'In Stock',
            approvalStatus: (p.approvalStatus || (p.published ? 'Published' : 'Pending')) as ProductApprovalStatus,
            published: Boolean(p.published),
            adminFeedback: p.adminFeedback,
            submittedAt: p.submittedAt,
            description: p.description,
            type: p.type,
            finish: p.finish,
            thickness: p.thickness,
            usage: p.usage,
            galleryImages: p.galleryImages,
            companyBrand: p.companyBrand,
            tileSize: p.tileSize,
            boxCoverageSqFt: p.boxCoverageSqFt,
            availableBoxes: p.availableBoxes,
            piecesPerBox: p.piecesPerBox,
            tileType: p.tileType,
            tileQuality: p.tileQuality,
            material: p.material,
            colorDesign: p.colorDesign,
            shape: p.shape,
            application: p.application,
            totalPiecesInStock: p.totalPiecesInStock,
          };
        });
        setProducts(mapped);
      } else {
        setProducts([]);
      }
    } catch (err) {
      console.error('Failed to load vendor products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let currentVendor = { id: 'vend-1', businessName: 'Rudresh Stores' };
    try {
      const stored = localStorage.getItem('rr_vendor_session');
      if (stored) {
        currentVendor = JSON.parse(stored);
      }
    } catch {}
    setVendorSession(currentVendor);
    loadProducts(currentVendor.id);

    // Load Admin-managed category specification options
    fetch('/api/cms/settings', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setSpecConfig(getMergedProductSpecConfig(data.settings));
        }
      })
      .catch(() => {});
  }, []);

  const counts = {
    All: products.length,
    Published: products.filter((p) => p.published || p.approvalStatus === 'Published').length,
    Pending: products.filter((p) => p.approvalStatus === 'Pending' || p.approvalStatus === 'Under Review').length,
    'Changes Requested': products.filter((p) => p.approvalStatus === 'Changes Requested').length,
    Rejected: products.filter((p) => p.approvalStatus === 'Rejected').length,
  };

  const filtered = products.filter((p) => {
    let matchesTab = true;
    if (activeTab === 'Published') matchesTab = p.published || p.approvalStatus === 'Published';
    else if (activeTab === 'Pending') matchesTab = (p.approvalStatus === 'Pending' || p.approvalStatus === 'Under Review') && !p.published;
    else if (activeTab === 'Changes Requested') matchesTab = p.approvalStatus === 'Changes Requested';
    else if (activeTab === 'Rejected') matchesTab = p.approvalStatus === 'Rejected';

    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const uploadFileToStorage = async (file: File): Promise<string | null> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'products');
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        return data.url;
      }
    } catch {
      // Fallback to local data URL if S3 is not configured
    }
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    const url = await uploadFileToStorage(file);
    if (url) setFormImage(url);
    setUploadingImage(false);
    e.target.value = '';
  };

  const handleGalleryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingGallery(true);
    const uploaded: string[] = [];
    for (const file of files) {
      const url = await uploadFileToStorage(file);
      if (url) uploaded.push(url);
    }
    if (uploaded.length > 0) {
      setFormGalleryImages((prev) => Array.from(new Set([...prev, ...uploaded])).slice(0, 9));
    }
    setUploadingGallery(false);
    e.target.value = '';
  };

  const handleMultiImageDrop = async (filesList: FileList | null) => {
    const files = Array.from(filesList || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setUploadingGallery(true);
    const uploaded: string[] = [];
    for (const file of files.slice(0, 10)) {
      const url = await uploadFileToStorage(file);
      if (url) uploaded.push(url);
    }
    if (uploaded.length > 0) {
      if (!formImage || formImage.startsWith('/assets/')) {
        setFormImage(uploaded[0]);
        if (uploaded.length > 1) {
          setFormGalleryImages((prev) => Array.from(new Set([...prev, ...uploaded.slice(1)])).slice(0, 9));
        }
      } else {
        setFormGalleryImages((prev) => Array.from(new Set([...prev, ...uploaded])).slice(0, 9));
      }
    }
    setUploadingGallery(false);
  };

  const resolveSelectWithOther = (selected: string, custom: string) =>
    selected === 'Other' ? custom.trim() : selected.trim();

  const applySelectValue = (
    value: string | undefined,
    options: string[],
    setSelect: (v: string) => void,
    setCustom: (v: string) => void,
    fallbackDefault = ''
  ) => {
    const val = (value || '').trim();
    if (!val) {
      setSelect(fallbackDefault);
      setCustom('');
      return;
    }
    if (options.includes(val)) {
      setSelect(val);
      setCustom('');
    } else {
      setSelect('Other');
      setCustom(val);
    }
  };

  const openEdit = (product: VendorProductItem) => {
    setFormError(null);
    setEditingProduct(product);
    setFormName(product.name);
    setFormCategory(product.category);
    setFormPrice(product.vendorPrice.toString());
    setFormUnit(product.unit);
    setFormStock(product.stock.toString());
    setFormImage(product.image || '/assets/prod_italian_white_grand.png');
    setFormGalleryImages(
      (product.galleryImages || []).filter((img) => img && img !== product.image)
    );
    setFormType(product.type || 'Natural Stone');
    setFormFinish(product.finish || 'Polished High Gloss');
    setFormThickness(product.thickness || '18mm - 20mm');
    setFormUsage(product.usage || 'Flooring, Countertops, Wall Cladding');
    setFormDescription(product.description || '');

    applySelectValue(product.companyBrand, specConfig.tileBrands, setTileBrandSelect, setTileBrandCustom);
    applySelectValue(product.tileSize, specConfig.tileSizes, setTileSizeSelect, setTileSizeCustom);
    setTileBoxCoverage(product.boxCoverageSqFt !== undefined ? String(product.boxCoverageSqFt) : '16');
    setTileAvailableBoxes(product.availableBoxes !== undefined ? String(product.availableBoxes) : '20');
    setTilePiecesPerBox(product.piecesPerBox !== undefined ? String(product.piecesPerBox) : '4');
    applySelectValue(product.tileType || product.type, specConfig.tileTypes, setTileTypeSelect, setTileTypeCustom);
    applySelectValue(product.tileQuality, specConfig.tileQualities, setTileQualitySelect, setTileQualityCustom);
    setTileMaterialSelect(product.material || 'Vitrified');
    setTileColorDesignSelect(product.colorDesign || 'Marble');
    setTileThicknessSelect(
      product.thickness && product.thickness !== product.tileSize ? product.thickness : '9 mm'
    );
    setTileShapeSelect(product.shape || 'Square');
    setTileApplication(Array.isArray(product.application) ? product.application : ['Floor', 'Wall']);

    setModalOpen(true);
  };

  const openNew = () => {
    setFormError(null);
    setEditingProduct(null);
    setFormName('');
    setFormCategory('Marble');
    setFormPrice('350');
    setFormUnit('/ Sq.ft');
    setFormStock('1000');
    setFormImage('/assets/prod_italian_white_grand.png');
    setFormGalleryImages([]);
    setFormType('Natural Stone');
    setFormFinish('Mirror Polished');
    setFormThickness('18mm');
    setFormUsage('Flooring & Wall Cladding');
    setFormDescription('');

    setTileBrandSelect('');
    setTileBrandCustom('');
    setTileSizeSelect('2 × 2 ft');
    setTileSizeCustom('');
    setTileBoxCoverage('16');
    setTileAvailableBoxes('');
    setTilePiecesPerBox('4');
    setTileTypeSelect('Glassy');
    setTileTypeCustom('');
    setTileQualitySelect('Premium');
    setTileQualityCustom('');
    setTileMaterialSelect('Vitrified');
    setTileColorDesignSelect('Marble');
    setTileThicknessSelect('9 mm');
    setTileShapeSelect('Square');
    setTileApplication(['Floor', 'Wall']);

    setModalOpen(true);
  };

  const calculatedTileTotalSqFt = calculateTileTotalSqFt(tileAvailableBoxes, tileBoxCoverage);
  const calculatedTileTotalPieces =
    (Number(tileAvailableBoxes) || 0) > 0 && (Number(tilePiecesPerBox) || 0) > 0
      ? Math.round((Number(tileAvailableBoxes) || 0) * (Number(tilePiecesPerBox) || 0))
      : 0;

  const handleTileSizeSelect = (sizeLabel: string) => {
    setTileSizeSelect(sizeLabel);
    if (sizeLabel !== 'Other') {
      setTileSizeCustom('');
      const preset = TILE_SIZE_PRESETS.find((p) => p.label === sizeLabel);
      if (preset) {
        const pcs = Number(tilePiecesPerBox) || 4;
        setTileBoxCoverage(String(preset.sqFtPerPiece * pcs));
      }
    }
  };

  const handlePiecesPerBoxChange = (val: string) => {
    setTilePiecesPerBox(val);
    const preset = TILE_SIZE_PRESETS.find((p) => p.label === tileSizeSelect);
    const pcs = Number(val);
    if (preset && Number.isFinite(pcs) && pcs > 0) {
      setTileBoxCoverage(String(preset.sqFtPerPiece * pcs));
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Product Title / Name is required.');
      return;
    }
    if (!formImage.trim()) {
      setFormError('Product Image is required.');
      return;
    }

    const rawPrice = Number(formPrice.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
      setFormError('Please enter a valid positive Wholesale Price (₹ / Sq. Ft.).');
      return;
    }

    const normalizedCategory = (
      formCategory === 'Building' || formCategory === 'Marble & Stone' ? 'Marble' : formCategory
    ) as Product['category'];

    let payload: Partial<Product>;

    if (normalizedCategory === 'Tiles') {
      const companyBrand = resolveSelectWithOther(tileBrandSelect, tileBrandCustom);
      const tileSize = resolveSelectWithOther(tileSizeSelect, tileSizeCustom);
      const tileType = resolveSelectWithOther(tileTypeSelect, tileTypeCustom);
      const tileQuality = resolveSelectWithOther(tileQualitySelect, tileQualityCustom);
      const boxCoverage = Number(tileBoxCoverage);
      const availableBoxes = Number(tileAvailableBoxes);
      const piecesPerBox = Number(tilePiecesPerBox);

      if (!companyBrand) {
        setFormError('Company / Brand is required for Tiles.');
        return;
      }
      if (!tileSize) {
        setFormError('Tile Size is required.');
        return;
      }
      if (!Number.isFinite(boxCoverage) || boxCoverage <= 0) {
        setFormError('1 Box Coverage (Sq. Ft.) must be greater than 0.');
        return;
      }
      if (!Number.isFinite(availableBoxes) || availableBoxes < 0) {
        setFormError('Available Boxes cannot be negative.');
        return;
      }
      if (!Number.isFinite(piecesPerBox) || piecesPerBox <= 0) {
        setFormError('Pieces Per Box must be greater than 0.');
        return;
      }
      if (!tileType) {
        setFormError('Type (e.g. Glazed, Matt) is required.');
        return;
      }
      if (!tileQuality) {
        setFormError('Tile Type / Quality (e.g. Premium, Standard) is required.');
        return;
      }

      const totalSqFt = calculateTileTotalSqFt(availableBoxes, boxCoverage);
      const gallery = Array.from(new Set([formImage.trim(), ...formGalleryImages].filter(Boolean)));

      payload = {
        id: editingProduct?.id,
        name: formName.trim(),
        category: 'Tiles',
        pricePerSqFt: rawPrice,
        vendorPrice: rawPrice,
        vendorBasePrice: rawPrice,
        availableStockSqFt: totalSqFt,
        stockStatus: totalSqFt <= 0 ? 'Out of Stock' : 'In Stock',
        image: formImage.trim(),
        galleryImages: gallery,
        type: tileType,
        finish: tileType,
        thickness: tileThicknessSelect || tileSize,
        usage: tileApplication.length > 0 ? `${tileApplication.join(', ')} Applications` : 'Flooring & Wall Cladding',
        companyBrand,
        tileSize,
        boxCoverageSqFt: boxCoverage,
        availableBoxes,
        piecesPerBox,
        tileType,
        tileQuality,
        material: tileMaterialSelect,
        colorDesign: tileColorDesignSelect,
        shape: tileShapeSelect,
        application: tileApplication,
        totalPiecesInStock: Math.round(availableBoxes * piecesPerBox),
        description: formDescription.trim(),
        vendorId: vendorSession.id,
        vendorName: vendorSession.businessName || vendorSession.name || 'Vendor Partner',
        vendorLocation: 'Hyderabad',
        approvalStatus: 'Pending',
        published: false,
      };
    } else {
      const stockVal = Number(formStock);
      if (!Number.isFinite(stockVal) || stockVal < 0) {
        setFormError('Available Stock (Sq.ft) cannot be negative.');
        return;
      }

      const gallery = Array.from(new Set([formImage.trim(), ...formGalleryImages].filter(Boolean)));

      payload = {
        id: editingProduct?.id,
        name: formName.trim(),
        category: normalizedCategory,
        pricePerSqFt: rawPrice,
        vendorPrice: rawPrice,
        vendorBasePrice: rawPrice,
        availableStockSqFt: stockVal,
        stockStatus: stockVal <= 0 ? 'Out of Stock' : 'In Stock',
        image: formImage.trim(),
        galleryImages: gallery,
        type: formType.trim() || 'Natural Stone',
        finish: formFinish.trim() || 'Mirror Polished',
        thickness: formThickness.trim() || '18mm',
        usage: formUsage.trim() || 'Flooring & Wall Cladding',
        description: formDescription.trim(),
        vendorId: vendorSession.id,
        vendorName: vendorSession.businessName || vendorSession.name || 'Vendor Partner',
        vendorLocation: 'Hyderabad',
        approvalStatus: 'Pending',
        published: false,
      };
    }

    try {
      setSubmitting(true);
      const isUpdating = Boolean(editingProduct?.id);
      const res = await fetch('/api/cms/products', {
        method: isUpdating ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        showToast(
          editingProduct?.approvalStatus === 'Changes Requested'
            ? '✓ Product revised and resubmitted for Admin Approval'
            : isUpdating
            ? '✓ Product details updated'
            : '✓ Product submitted for Admin Price Review & Approval'
        );
        setModalOpen(false);
        loadProducts(vendorSession.id);
      } else {
        setFormError(data.message || 'Failed to save product');
      }
    } catch (err: any) {
      setFormError(err.message || 'Error communicating with database');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to withdraw this product submission?')) return;
    try {
      const res = await fetch(`/api/cms/products?id=${id}&vendorId=${vendorSession.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('✓ Product withdrawn from catalog');
        loadProducts(vendorSession.id);
      } else {
        alert(data.message || 'Delete failed');
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting product');
    }
  };

  const getStatusBadge = (item: VendorProductItem) => {
    if (item.published || item.approvalStatus === 'Published') {
      return (
        <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Live on Storefront
        </span>
      );
    }
    switch (item.approvalStatus) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
            <Check className="w-3 h-3 text-blue-600" /> Approved (Queued for Publish)
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200">
            <Clock className="w-3 h-3 text-purple-600" /> Under Admin Review
          </span>
        );
      case 'Changes Requested':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-300 animate-pulse">
            <AlertTriangle className="w-3 h-3 text-amber-600" /> Changes Requested
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Rejected
          </span>
        );
      case 'Pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[9.5px] font-black bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" /> Pending Admin Approval
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-full overflow-x-hidden p-3 sm:p-6 lg:p-8 space-y-4 max-w-5xl mx-auto font-sans">
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-300">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-lg font-black text-gray-900 tracking-tight">My Product Requests &amp; Catalog</h1>
          <p className="text-xs text-gray-500">
            Submit marble slabs with your quoted wholesale price. Admin reviews and publishes products live.
          </p>
        </div>

        <button
          onClick={openNew}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/25 transition cursor-pointer active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Submit New Product</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative w-full max-w-full">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your submitted products, materials, stone..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 placeholder:text-gray-400 outline-none focus:border-brand-500 shadow-2xs"
        />
      </div>

      {/* Filter Status Tabs (PHASE 6: MY PRODUCT REQUESTS) */}
      <div className="w-full max-w-full overflow-x-auto pb-1.5 scrollbar-none flex items-center gap-2">
        {(['All', 'Published', 'Pending', 'Changes Requested', 'Rejected'] as TabType[]).map((tab) => {
          const isActive = activeTab === tab;
          const count = counts[tab];
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? 'bg-brand-500 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span>{tab}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                  isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Products List */}
      <div className="space-y-3 w-full max-w-full">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading your submissions...</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-gray-100 p-8 space-y-2">
            <Package className="w-10 h-10 text-gray-300 mx-auto" />
            <h3 className="text-sm font-bold text-gray-700">No products found</h3>
            <p className="text-xs text-gray-400">Click &ldquo;Submit New Product&rdquo; above to list your marble slabs for admin review.</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="w-full max-w-full p-3.5 sm:p-4 bg-white rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden"
            >
              {/* Product Thumbnail & Details */}
              <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                <div className="w-16 h-16 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1 shadow-2xs">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-contain rounded-lg"
                    onError={(e) => {
                      e.currentTarget.src = '/assets/cat_marbles_grand.png';
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {item.name}
                    </h3>
                    {getStatusBadge(item)}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-1">
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase font-semibold">Your Submitted Price: </span>
                      <strong className="text-gray-900 font-black">₹{item.vendorPrice}{item.unit}</strong>
                    </div>

                    <div className="text-gray-500 text-[11px]">
                      Stock: <strong className="text-gray-800">{item.stock} Sq.ft</strong>
                    </div>
                  </div>

                  {item.category === 'Tiles' && (item.companyBrand || item.tileSize || item.tileQuality) && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      {item.companyBrand && (
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          {item.companyBrand}
                        </span>
                      )}
                      {item.tileSize && (
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          {item.tileSize}
                        </span>
                      )}
                      {item.availableBoxes !== undefined && item.boxCoverageSqFt !== undefined && (
                        <span className="text-[10px] font-bold bg-brand-50 text-brand-700 px-2 py-0.5 rounded-md">
                          {item.availableBoxes} Boxes × {item.boxCoverageSqFt} Sq.Ft
                        </span>
                      )}
                      {item.tileType && (
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          {item.tileType}
                        </span>
                      )}
                      {item.tileQuality && (
                        <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md">
                          {item.tileQuality}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Admin Feedback banner if Changes Requested or Rejected */}
                  {item.adminFeedback && (
                    <div className="mt-2 p-2 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Admin Feedback: </strong>
                        <span>{item.adminFeedback}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {item.approvalStatus === 'Changes Requested' && (
                  <button
                    onClick={() => openEdit(item)}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition cursor-pointer active:scale-95"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Edit &amp; Resubmit</span>
                  </button>
                )}

                {item.approvalStatus !== 'Changes Requested' && (
                  <button
                    onClick={() => openEdit(item)}
                    className="px-3 py-1.5 bg-pink-50 hover:bg-pink-100 text-brand-600 rounded-xl text-xs font-bold flex items-center gap-1 border border-pink-200 transition cursor-pointer active:scale-95"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                )}

                {/* Only allow deleting if not published or if changes requested/rejected */}
                {!item.published && (
                  <button
                    onClick={() => handleDeleteProduct(item.id)}
                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold flex items-center transition cursor-pointer active:scale-95"
                    title="Withdraw Submission"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="bg-[#F8FAFC] rounded-3xl max-w-5xl w-full p-4 sm:p-6 shadow-2xl border border-gray-200 space-y-4 animate-in fade-in duration-200 my-auto max-h-[94vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center border border-brand-100 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-gray-900">
                    {editingProduct
                      ? editingProduct.approvalStatus === 'Changes Requested'
                        ? 'Revise & Resubmit Product'
                        : 'Edit Product Submission'
                      : formCategory === 'Tiles'
                      ? 'Add Tile Product'
                      : 'Submit New Product for Admin Review'}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    {formCategory === 'Tiles'
                      ? 'Enter complete details of your tile product to submit for Admin approval.'
                      : 'Enter your quoted price. Admin reviews and publishes to live marketplace.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 p-1.5 rounded-xl hover:bg-gray-200/70 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If Changes Requested, display feedback at top of modal */}
            {editingProduct?.adminFeedback && (
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-1 shrink-0">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Admin Feedback to Address:</span>
                </div>
                <p className="text-[11.5px] leading-relaxed">{editingProduct.adminFeedback}</p>
              </div>
            )}

            {formError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-[11.5px] font-bold flex items-center gap-2 shrink-0">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* Scrollable Two-Column Modal Body */}
            <div className="overflow-y-auto pr-1 flex-1">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                {/* LEFT COLUMN: Form Sections */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Card 1: Basic Information */}
                  <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black text-gray-900 border-b border-gray-100 pb-2">
                      <Info className="w-4 h-4 text-brand-500" />
                      <span>Basic Information</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-gray-700 font-bold mb-1">Product Name *</label>
                        <input
                          type="text"
                          required
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder={
                            formCategory === 'Tiles'
                              ? 'e.g. Marble Glossy Tile'
                              : 'e.g. Italian Statuario White Marble Slab'
                          }
                          className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                        />
                      </div>

                      {formCategory === 'Tiles' ? (
                        <div>
                          <label className="block text-gray-700 font-bold mb-1">Tiles Brand Name *</label>
                          <select
                            required
                            value={tileBrandSelect}
                            onChange={(e) => setTileBrandSelect(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                          >
                            <option value="">Select Brand</option>
                            {specConfig.tileBrands.map((brand) => (
                              <option key={brand} value={brand}>
                                {brand}
                              </option>
                            ))}
                            <option value="Other">Other</option>
                          </select>
                          {tileBrandSelect === 'Other' && (
                            <input
                              type="text"
                              required
                              value={tileBrandCustom}
                              onChange={(e) => setTileBrandCustom(e.target.value)}
                              placeholder="Enter Brand Name"
                              className="mt-2 w-full px-3 py-2 bg-white border border-brand-300 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                            />
                          )}
                        </div>
                      ) : (
                        <div>
                          <label className="block text-gray-700 font-bold mb-1">Available Stock (Sq.ft) *</label>
                          <input
                            type="number"
                            min="0"
                            required
                            value={formStock}
                            onChange={(e) => setFormStock(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                      <div>
                        <label className="block text-gray-700 font-bold mb-1">Category *</label>
                        <select
                          value={formCategory}
                          onChange={(e) => {
                            setFormError(null);
                            setFormCategory(e.target.value);
                          }}
                          className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold text-gray-800 bg-white outline-none focus:border-brand-500"
                        >
                          {categories.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {formCategory === 'Tiles' && (
                        <div>
                          <label className="block text-gray-700 font-bold mb-1">Tile Type / Grade *</label>
                          <div className="flex flex-wrap gap-1.5">
                            {specConfig.tileQualities.map((q) => {
                              const active = tileQualitySelect === q;
                              return (
                                <button
                                  key={q}
                                  type="button"
                                  onClick={() => {
                                    setTileQualitySelect(q);
                                    setTileQualityCustom('');
                                  }}
                                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                                    active
                                      ? 'bg-brand-50 border-brand-500 text-brand-700 shadow-2xs'
                                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                                  }`}
                                >
                                  <Layers className="w-3 h-3" />
                                  <span>{q}</span>
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => setTileQualitySelect('Other')}
                              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                                tileQualitySelect === 'Other'
                                  ? 'bg-brand-50 border-brand-500 text-brand-700'
                                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              Other
                            </button>
                          </div>
                          {tileQualitySelect === 'Other' && (
                            <input
                              type="text"
                              required
                              value={tileQualityCustom}
                              onChange={(e) => setTileQualityCustom(e.target.value)}
                              placeholder="Enter Custom Grade"
                              className="mt-2 w-full px-3 py-1.5 bg-white border border-brand-300 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {formCategory === 'Tiles' ? (
                    <>
                      {/* Card 2: Tile Size & Coverage */}
                      <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                        <div className="flex items-center gap-2 text-xs font-black text-gray-900 border-b border-gray-100 pb-2">
                          <Maximize2 className="w-4 h-4 text-brand-500" />
                          <span>Tile Size &amp; Coverage</span>
                        </div>

                        <div>
                          <label className="block text-gray-700 font-bold mb-2">Tile Size (Length × Width) *</label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {TILE_SIZE_PRESETS.map((preset) => {
                              const isSelected = tileSizeSelect === preset.label;
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => handleTileSizeSelect(preset.label)}
                                  className={`relative p-2.5 rounded-xl border text-center transition cursor-pointer ${
                                    isSelected
                                      ? 'bg-brand-50/70 border-brand-500 text-brand-800 shadow-2xs'
                                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center">
                                      <Check className="w-2.5 h-2.5" />
                                    </span>
                                  )}
                                  <div className="font-black text-xs">{preset.label}</div>
                                  <div className="text-[10px] text-gray-500 mt-0.5">({preset.sub})</div>
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => handleTileSizeSelect('Other')}
                              className={`p-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-bold text-xs transition cursor-pointer ${
                                tileSizeSelect === 'Other'
                                  ? 'bg-brand-50/70 border-brand-500 text-brand-800'
                                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              <Ruler className="w-3.5 h-3.5" />
                              <span>Custom</span>
                            </button>
                          </div>

                          {tileSizeSelect === 'Other' && (
                            <input
                              type="text"
                              required
                              value={tileSizeCustom}
                              onChange={(e) => setTileSizeCustom(e.target.value)}
                              placeholder="Enter Custom Size (e.g. 600 × 600 mm or 1200 × 600 mm)"
                              className="mt-2.5 w-full px-3 py-2 bg-white border border-brand-300 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                            />
                          )}
                        </div>
                      </div>

                      {/* Card 3: Packaging & Stock */}
                      <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                        <div className="flex items-center gap-2 text-xs font-black text-gray-900 border-b border-gray-100 pb-2">
                          <Box className="w-4 h-4 text-brand-500" />
                          <span>Packaging &amp; Stock</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Pieces per Box *</label>
                            <div className="relative">
                              <input
                                type="number"
                                required
                                min="1"
                                step="1"
                                value={tilePiecesPerBox}
                                onChange={(e) => handlePiecesPerBoxChange(e.target.value)}
                                placeholder="4"
                                className="w-full px-3 py-2 pr-10 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-gray-400">
                                pcs
                              </span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Available Boxes *</label>
                            <div className="relative">
                              <input
                                type="number"
                                required
                                min="0"
                                step="1"
                                value={tileAvailableBoxes}
                                onChange={(e) => setTileAvailableBoxes(e.target.value)}
                                placeholder="120"
                                className="w-full px-3 py-2 pr-14 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-gray-400">
                                boxes
                              </span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-gray-700 font-bold mb-1">1 Box Coverage *</label>
                            <div className="relative">
                              <input
                                type="number"
                                required
                                min="0.01"
                                step="any"
                                value={tileBoxCoverage}
                                onChange={(e) => setTileBoxCoverage(e.target.value)}
                                placeholder="16"
                                className="w-full px-3 py-2 pr-12 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-gray-400">
                                sq.ft
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Live Calculated Summary Banner */}
                        <div className="p-3 bg-brand-50/70 border border-brand-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="flex items-center justify-between sm:justify-start gap-2">
                            <span className="text-[11px] font-semibold text-brand-900">Total Pieces in Stock:</span>
                            <strong className="text-sm font-black text-brand-700">
                              {calculatedTileTotalPieces.toLocaleString('en-IN')} pcs
                            </strong>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-2">
                            <span className="text-[11px] font-semibold text-brand-900">Total Coverage:</span>
                            <strong className="text-sm font-black text-brand-700">
                              {calculatedTileTotalSqFt.toLocaleString('en-IN')} ft²
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Card 4: Additional Details */}
                      <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                        <div className="flex items-center gap-2 text-xs font-black text-gray-900 border-b border-gray-100 pb-2">
                          <List className="w-4 h-4 text-brand-500" />
                          <span>Additional Details</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Finish / Surface *</label>
                            <select
                              required
                              value={tileTypeSelect}
                              onChange={(e) => setTileTypeSelect(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                            >
                              <option value="">Select Finish</option>
                              {specConfig.tileTypes.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                              <option value="Other">Other</option>
                            </select>
                            {tileTypeSelect === 'Other' && (
                              <input
                                type="text"
                                required
                                value={tileTypeCustom}
                                onChange={(e) => setTileTypeCustom(e.target.value)}
                                placeholder="Enter Finish"
                                className="mt-1.5 w-full px-2.5 py-1.5 bg-white border border-brand-300 rounded-xl font-bold text-gray-800 outline-none"
                              />
                            )}
                          </div>

                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Material *</label>
                            <select
                              value={tileMaterialSelect}
                              onChange={(e) => setTileMaterialSelect(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                            >
                              {TILE_MATERIAL_OPTIONS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Color / Design *</label>
                            <select
                              value={tileColorDesignSelect}
                              onChange={(e) => setTileColorDesignSelect(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-bold text-gray-800 outline-none focus:border-brand-500"
                            >
                              {TILE_COLOR_DESIGN_OPTIONS.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Thickness (Optional)</label>
                            <select
                              value={tileThicknessSelect}
                              onChange={(e) => setTileThicknessSelect(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 outline-none focus:border-brand-500"
                            >
                              {TILE_THICKNESS_OPTIONS.map((th) => (
                                <option key={th} value={th}>
                                  {th}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Shape</label>
                            <select
                              value={tileShapeSelect}
                              onChange={(e) => setTileShapeSelect(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 outline-none focus:border-brand-500"
                            >
                              {TILE_SHAPE_OPTIONS.map((sh) => (
                                <option key={sh} value={sh}>
                                  {sh}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-gray-700 font-bold mb-1">Application (Optional)</label>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {TILE_APPLICATION_OPTIONS.map((app) => {
                                const checked = tileApplication.includes(app);
                                return (
                                  <label
                                    key={app}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-700 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        if (e.target.checked) {
                                          setTileApplication((prev) => [...prev, app]);
                                        } else {
                                          setTileApplication((prev) => prev.filter((item) => item !== app));
                                        }
                                      }}
                                      className="w-3.5 h-3.5 accent-brand-600 rounded"
                                    />
                                    <span>{app}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-gray-700 font-bold mb-1">Description (Optional)</label>
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={formDescription}
                            onChange={(e) => setFormDescription(e.target.value)}
                            placeholder="e.g., Premium glossy tiles with marble finish, suitable for floor and wall applications."
                            className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none focus:border-brand-500"
                          />
                          <div className="text-right text-[10px] text-gray-400 mt-0.5">
                            {formDescription.length} / 500
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* Non-Tile Category Specifications (Marble, Granite, Natural Stone, Quartz, Collections) */
                    <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                      <div className="text-xs font-black text-gray-900 border-b border-gray-100 pb-2">
                        Stone / Product Specifications
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-gray-700 font-bold text-[11px] mb-1">Type</label>
                          <select
                            value={STONE_TYPE_OPTIONS.includes(formType) ? formType : 'Other'}
                            onChange={(e) => {
                              if (e.target.value !== 'Other') setFormType(e.target.value);
                            }}
                            className="w-full px-2.5 py-2 bg-white border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none focus:border-brand-500"
                          >
                            {STONE_TYPE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                            {!STONE_TYPE_OPTIONS.includes(formType) && formType && (
                              <option value="Other">{formType}</option>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-gray-700 font-bold text-[11px] mb-1">Finish</label>
                          <select
                            value={STONE_FINISH_OPTIONS.includes(formFinish) ? formFinish : 'Other'}
                            onChange={(e) => {
                              if (e.target.value !== 'Other') setFormFinish(e.target.value);
                            }}
                            className="w-full px-2.5 py-2 bg-white border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none focus:border-brand-500"
                          >
                            {STONE_FINISH_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                            {!STONE_FINISH_OPTIONS.includes(formFinish) && formFinish && (
                              <option value="Other">{formFinish}</option>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-gray-700 font-bold text-[11px] mb-1">Thickness</label>
                          <select
                            value={STONE_THICKNESS_OPTIONS.includes(formThickness) ? formThickness : 'Other'}
                            onChange={(e) => {
                              if (e.target.value !== 'Other') setFormThickness(e.target.value);
                            }}
                            className="w-full px-2.5 py-2 bg-white border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none focus:border-brand-500"
                          >
                            {STONE_THICKNESS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                            {!STONE_THICKNESS_OPTIONS.includes(formThickness) && formThickness && (
                              <option value="Other">{formThickness}</option>
                            )}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-gray-700 font-bold mb-1">Description / Slab Notes</label>
                        <textarea
                          rows={2}
                          value={formDescription}
                          onChange={(e) => setFormDescription(e.target.value)}
                          placeholder="Quarry batch details, color variations, minimum order notes..."
                          className="w-full px-3 py-2 border border-gray-200 rounded-xl font-medium text-xs text-gray-800 outline-none focus:border-brand-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* CRITICAL: VENDOR QUOTED WHOLESALE PRICE */}
                  <div className="p-3.5 bg-brand-50/60 rounded-2xl border border-brand-200 space-y-1.5">
                    <label className="block font-black text-brand-900 text-xs">
                      Your Quoted Wholesale Price (₹ / Sq.ft) *
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black text-brand-600">₹</span>
                      <input
                        type="number"
                        required
                        min="1"
                        step="1"
                        value={formPrice}
                        onChange={(e) => setFormPrice(e.target.value)}
                        placeholder="e.g. 350"
                        disabled={Boolean(editingProduct?.published)}
                        className="w-full px-3 py-2 bg-white border border-brand-300 rounded-xl font-black text-sm text-gray-900 outline-none focus:border-brand-600 disabled:bg-gray-100 disabled:text-gray-500"
                      />
                    </div>
                    {editingProduct?.published ? (
                      <p className="text-[10.5px] text-gray-500">
                        This product is published live. To request a price modification, submit a change request through Admin.
                      </p>
                    ) : (
                      <p className="text-[10.5px] text-brand-700 font-medium">
                        This is your base quote to Radhesh &amp; Rudresh. Super Admin sets the final public marketplace price.
                      </p>
                    )}
                  </div>
                </div>

                {/* RIGHT COLUMN: Product Images & Live Product Preview */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Product Images Card */}
                  <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <div className="flex items-center gap-2 text-xs font-black text-gray-900">
                        <ImageIcon className="w-4 h-4 text-brand-500" />
                        <span>Product Images *</span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-medium">Up to 10 images</span>
                    </div>

                    <p className="text-[11px] text-gray-500">
                      Upload clear, high-quality images. Click any thumbnail to set it as Primary.
                    </p>

                    {/* Drag & Drop Upload Zone */}
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingImages(true);
                      }}
                      onDragLeave={() => setIsDraggingImages(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingImages(false);
                        handleMultiImageDrop(e.dataTransfer.files);
                      }}
                      className={`block border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition ${
                        isDraggingImages
                          ? 'border-brand-500 bg-brand-50/60'
                          : 'border-gray-300 hover:border-brand-400 bg-slate-50/70'
                      }`}
                    >
                      <Upload className="w-6 h-6 text-brand-500 mx-auto mb-1.5" />
                      <div className="text-xs font-bold text-gray-800">
                        {uploadingImage || uploadingGallery
                          ? 'Uploading images...'
                          : 'Drag & drop images here, or click to upload'}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        JPG, PNG, WebP • Max 5 MB each
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploadingImage || uploadingGallery}
                        onChange={(e) => {
                          handleMultiImageDrop(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>

                    {/* Thumbnail Grid (Primary + Additional Gallery) */}
                    {(() => {
                      const allImages = Array.from(
                        new Set([formImage, ...formGalleryImages].filter((u): u is string => Boolean(u && u.trim())))
                      );
                      return (
                        allImages.length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {allImages.map((imgUrl, idx) => {
                              const isPrimary = idx === 0;
                              return (
                                <div
                                  key={`${imgUrl}-${idx}`}
                                  onClick={() => {
                                    if (!isPrimary) {
                                      setFormImage(imgUrl);
                                      setFormGalleryImages(allImages.filter((u) => u !== imgUrl));
                                    }
                                  }}
                                  className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition ${
                                    isPrimary
                                      ? 'border-brand-500 shadow-xs'
                                      : 'border-gray-200 hover:border-brand-300'
                                  }`}
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`Product ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.src = '/assets/cat_marbles_grand.png';
                                    }}
                                  />
                                  {isPrimary && (
                                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-brand-600 text-white text-[9px] font-black">
                                      Primary
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isPrimary) {
                                        const remaining = allImages.slice(1);
                                        setFormImage(remaining[0] || '');
                                        setFormGalleryImages(remaining.slice(1));
                                      } else {
                                        setFormGalleryImages((prev) => prev.filter((u) => u !== imgUrl));
                                      }
                                    }}
                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white/90 text-gray-700 hover:bg-rose-600 hover:text-white flex items-center justify-center shadow-xs transition"
                                    title="Remove image"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )
                      );
                    })()}

                    {/* Quick Presets */}
                    <div className="pt-1 border-t border-gray-100">
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                        <span className="text-[9.5px] font-bold text-gray-400 shrink-0">Presets:</span>
                        {presetImages.map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => setFormImage(p.src)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 transition ${
                              formImage === p.src
                                ? 'bg-brand-500 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Live Product Preview Card */}
                  <div className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black text-gray-900 border-b border-gray-100 pb-2">
                      <Eye className="w-4 h-4 text-brand-500" />
                      <span>Product Preview</span>
                    </div>

                    <div className="flex gap-3 items-start">
                      <div className="w-24 h-24 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden shrink-0">
                        <img
                          src={formImage || '/assets/cat_marbles_grand.png'}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/assets/cat_marbles_grand.png';
                          }}
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="font-black text-sm text-gray-900 truncate">
                          {formName.trim() || (formCategory === 'Tiles' ? 'Marble Glossy Tile' : 'Product Title')}
                        </div>
                        <div className="text-[11px] font-bold text-gray-500">
                          {formCategory === 'Tiles'
                            ? resolveSelectWithOther(tileBrandSelect, tileBrandCustom) || 'Select Brand'
                            : formCategory}
                        </div>

                        {formCategory === 'Tiles' ? (
                          <>
                            <div className="flex flex-wrap gap-1">
                              {resolveSelectWithOther(tileQualitySelect, tileQualityCustom) && (
                                <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[10px] font-bold">
                                  {resolveSelectWithOther(tileQualitySelect, tileQualityCustom)}
                                </span>
                              )}
                              {resolveSelectWithOther(tileTypeSelect, tileTypeCustom) && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                  {resolveSelectWithOther(tileTypeSelect, tileTypeCustom)}
                                </span>
                              )}
                            </div>
                            <div className="space-y-0.5 text-[11px] text-gray-600 pt-1">
                              <div>
                                Size:{' '}
                                <strong className="text-gray-900">
                                  {resolveSelectWithOther(tileSizeSelect, tileSizeCustom) || '—'}
                                </strong>
                              </div>
                              <div>
                                Pieces per Box: <strong className="text-gray-900">{tilePiecesPerBox || 0} pcs</strong>
                              </div>
                              <div>
                                Available Boxes: <strong className="text-gray-900">{tileAvailableBoxes || 0}</strong>
                              </div>
                              <div>
                                Total Coverage:{' '}
                                <strong className="text-brand-700">
                                  {calculatedTileTotalSqFt.toLocaleString('en-IN')} ft²
                                </strong>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="space-y-0.5 text-[11px] text-gray-600 pt-1">
                            <div>
                              Finish: <strong className="text-gray-900">{formFinish}</strong>
                            </div>
                            <div>
                              Thickness: <strong className="text-gray-900">{formThickness}</strong>
                            </div>
                            <div>
                              Stock: <strong className="text-gray-900">{formStock || 0} Sq.ft</strong>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 bg-white hover:bg-gray-100 border border-gray-200 font-bold rounded-xl text-xs text-gray-700 cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-md shadow-brand-500/20 cursor-pointer active:scale-95 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Submitting...'
                    : editingProduct?.approvalStatus === 'Changes Requested'
                    ? 'Resubmit for Approval'
                    : 'Submit for Admin Approval'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
