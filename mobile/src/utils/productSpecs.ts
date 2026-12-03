import { Product } from '../types';

export interface ProductSpecEntry {
  label: string;
  value: string;
}

export function getProductSpecEntries(product: Product): ProductSpecEntry[] {
  if (product.category === 'Tiles') {
    const entries: ProductSpecEntry[] = [];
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
    if (product.availableStockSqFt !== undefined) {
      entries.push({ label: 'Total Coverage', value: `${product.availableStockSqFt.toLocaleString('en-IN')} Sq. Ft.` });
    }
    return entries;
  }

  const entries: ProductSpecEntry[] = [];
  if (product.type) entries.push({ label: 'Type', value: product.type });
  if (product.finish) entries.push({ label: 'Finish', value: product.finish });
  if (product.thickness) entries.push({ label: 'Thickness', value: product.thickness });
  if (product.usage) entries.push({ label: 'Usage', value: product.usage });
  if (product.availableStockSqFt !== undefined) {
    entries.push({ label: 'Available Stock', value: `${product.availableStockSqFt.toLocaleString('en-IN')} Sq. Ft.` });
  }
  return entries;
}
