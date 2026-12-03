import { Product, ProductSpecConfig, SiteSettings } from '@/types';

export const DEFAULT_PRODUCT_SPEC_CONFIG: ProductSpecConfig = {
  tileBrands: ['Kajaria', 'CERA', 'Somany', 'Johnson', 'Orientbell'],
  tileSizes: ['1 × 1 ft', '2 × 2 ft', '3 × 3 ft', '4 × 2 ft', '4 × 4 ft', '600 × 600 mm', '800 × 800 mm'],
  tileTypes: ['Glassy', 'Glazed', 'Matt', 'Glossy', 'Anti-Skid', 'Polished', 'Satin'],
  tileQualities: ['Medium', 'Premium', 'Glassy', 'Standard', 'Economy', 'Commercial'],
};

export const TILE_SIZE_PRESETS = [
  { label: '1 × 1 ft', sub: '12" × 12"', sqFtPerPiece: 1 },
  { label: '2 × 2 ft', sub: '24" × 24"', sqFtPerPiece: 4 },
  { label: '3 × 3 ft', sub: '36" × 36"', sqFtPerPiece: 9 },
  { label: '4 × 2 ft', sub: '48" × 24"', sqFtPerPiece: 8 },
  { label: '4 × 4 ft', sub: '48" × 48"', sqFtPerPiece: 16 },
];

export const TILE_MATERIAL_OPTIONS = ['Vitrified', 'Ceramic', 'Porcelain', 'Double Charge', 'Full Body'];
export const TILE_COLOR_DESIGN_OPTIONS = ['Marble', 'Wooden', 'Stone', 'Solid', 'Geometric', 'Terrazzo'];
export const TILE_THICKNESS_OPTIONS = ['8 mm', '9 mm', '10 mm', '12 mm', '15 mm'];
export const TILE_SHAPE_OPTIONS = ['Square', 'Rectangle', 'Hexagon'];
export const TILE_APPLICATION_OPTIONS = ['Floor', 'Wall', 'Indoor', 'Outdoor'];

export const STONE_TYPE_OPTIONS = [
  'Natural Stone',
  'Italian Marble',
  'Indian Marble',
  'Granite Slab',
  'Engineered Quartz',
  'Travertine',
  'Onyx',
];

export const STONE_FINISH_OPTIONS = [
  'Mirror Polished',
  'Polished High Gloss',
  'Honed',
  'Leather Finish',
  'Flamed',
  'Brushed',
  'Matte',
];

export const STONE_THICKNESS_OPTIONS = [
  '16mm',
  '18mm',
  '18mm - 20mm',
  '20mm',
  '25mm',
  '30mm',
];

export function getMergedProductSpecConfig(settings?: Partial<SiteSettings> | null): ProductSpecConfig {
  const cfg = settings?.productSpecConfig;
  return {
    tileBrands:
      Array.isArray(cfg?.tileBrands) && cfg.tileBrands.length > 0
        ? cfg.tileBrands
        : DEFAULT_PRODUCT_SPEC_CONFIG.tileBrands,
    tileSizes:
      Array.isArray(cfg?.tileSizes) && cfg.tileSizes.length > 0
        ? cfg.tileSizes
        : DEFAULT_PRODUCT_SPEC_CONFIG.tileSizes,
    tileTypes:
      Array.isArray(cfg?.tileTypes) && cfg.tileTypes.length > 0
        ? cfg.tileTypes
        : DEFAULT_PRODUCT_SPEC_CONFIG.tileTypes,
    tileQualities:
      Array.isArray(cfg?.tileQualities) && cfg.tileQualities.length > 0
        ? cfg.tileQualities
        : DEFAULT_PRODUCT_SPEC_CONFIG.tileQualities,
  };
}

export function calculateTileTotalSqFt(availableBoxes?: number | string, boxCoverageSqFt?: number | string): number {
  const boxes = Number(availableBoxes);
  const coverage = Number(boxCoverageSqFt);
  if (!Number.isFinite(boxes) || !Number.isFinite(coverage) || boxes < 0 || coverage < 0) {
    return 0;
  }
  return Math.round(boxes * coverage * 100) / 100;
}

export interface ProductSpecDisplayEntry {
  label: string;
  value: string;
}

export function getProductSpecEntries(product: Product): ProductSpecDisplayEntry[] {
  if (product.category === 'Tiles') {
    const entries: ProductSpecDisplayEntry[] = [];
    if (product.companyBrand) entries.push({ label: 'Brand / Company', value: product.companyBrand });
    if (product.tileSize) entries.push({ label: 'Tile Size', value: product.tileSize });
    if (product.tileQuality) entries.push({ label: 'Tile Type / Grade', value: product.tileQuality });
    if (product.tileType || product.type) {
      entries.push({ label: 'Finish / Surface', value: product.tileType || product.type });
    }
    if (product.material) entries.push({ label: 'Material', value: product.material });
    if (product.colorDesign) entries.push({ label: 'Color / Design', value: product.colorDesign });
    if (product.thickness && product.thickness !== product.tileSize) {
      entries.push({ label: 'Thickness', value: product.thickness });
    }
    if (product.shape) entries.push({ label: 'Shape', value: product.shape });
    if (Array.isArray(product.application) && product.application.length > 0) {
      entries.push({ label: 'Application', value: product.application.join(', ') });
    }
    if (product.piecesPerBox !== undefined && product.piecesPerBox > 0) {
      entries.push({ label: 'Pieces per Box', value: `${product.piecesPerBox} pcs` });
    }
    if (product.boxCoverageSqFt !== undefined && product.boxCoverageSqFt > 0) {
      entries.push({ label: '1 Box Coverage', value: `${product.boxCoverageSqFt} Sq. Ft.` });
    }
    if (product.availableBoxes !== undefined && product.availableBoxes >= 0) {
      entries.push({ label: 'Available Boxes', value: `${product.availableBoxes} boxes` });
    }
    if (product.availableBoxes !== undefined && product.piecesPerBox !== undefined) {
      const totalPcs = product.totalPiecesInStock ?? product.availableBoxes * product.piecesPerBox;
      entries.push({ label: 'Total Pieces in Stock', value: `${totalPcs.toLocaleString('en-IN')} pcs` });
    }
    const totalSqFt =
      product.boxCoverageSqFt && product.availableBoxes !== undefined
        ? calculateTileTotalSqFt(product.availableBoxes, product.boxCoverageSqFt)
        : product.availableStockSqFt;
    if (totalSqFt !== undefined) {
      entries.push({ label: 'Total Coverage', value: `${totalSqFt.toLocaleString('en-IN')} Sq. Ft.` });
    }
    return entries;
  }

  const entries: ProductSpecDisplayEntry[] = [];
  if (product.type) entries.push({ label: 'Type', value: product.type });
  if (product.finish) entries.push({ label: 'Finish', value: product.finish });
  if (product.thickness) entries.push({ label: 'Thickness', value: product.thickness });
  if (product.usage) entries.push({ label: 'Usage', value: product.usage });
  if (product.availableStockSqFt !== undefined) {
    entries.push({ label: 'Available Stock', value: `${product.availableStockSqFt} Sq. Ft.` });
  }
  return entries;
}
