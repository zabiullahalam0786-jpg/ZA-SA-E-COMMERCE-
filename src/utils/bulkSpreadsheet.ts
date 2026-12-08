import * as XLSX from 'xlsx';

export const ADMIN_BULK_HEADERS = [
  'sku',
  'title',
  'brand',
  'category',
  'subcategory',
  'price',
  'mrp',
  'stock',
  'sizes',
  'colors',
  'variants',
  'fulfillment_mode',
  'listing_source',
  'approval_status',
  'seller_id',
  'is_daily_deal',
  'is_trending',
  'is_best_seller',
  'is_new_arrival',
  'is_exclusive_deal',
  'style_group_key',
  'short_description',
  'image_url',
  'images',
];

export const SELLER_BULK_HEADERS = [
  'sku',
  'title',
  'brand',
  'category',
  'subcategory',
  'price',
  'mrp',
  'stock',
  'sizes',
  'colors',
  'variants',
  'fulfillment_mode',
  'is_daily_deal',
  'style_group_key',
  'short_description',
  'image_url',
  'images',
];

export async function parseSpreadsheetFile(file: File): Promise<{
  rows: Array<Record<string, unknown>>;
  sheetName: string;
  fileName: string;
}> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const wb = XLSX.read(text, { type: 'string' });
    const sheetName = wb.SheetNames[0] || 'Catalog';
    const sheet = wb.Sheets[sheetName];
    const rows = sheet
      ? XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
      : [];
    return { rows, sheetName, fileName: file.name };
  }

  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0] || 'Catalog';
  const sheet = wb.Sheets[sheetName];
  const rows = sheet
    ? XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    : [];
  return { rows, sheetName, fileName: file.name };
}

export function downloadExcelTemplate(
  filename: string,
  role: 'admin' | 'seller',
  categorySlugs: string[],
) {
  const headers = role === 'admin' ? ADMIN_BULK_HEADERS : SELLER_BULK_HEADERS;
  const wb = XLSX.utils.book_new();
  const catalogSheet = XLSX.utils.aoa_to_sheet([headers]);
  catalogSheet['!cols'] = headers.map((h) => ({ wch: Math.max(14, h.length + 4) }));
  XLSX.utils.book_append_sheet(wb, catalogSheet, 'CatalogUpload');

  const guideRows = [
    ['Column', 'Required', 'Format / Accepted Values'],
    ['sku', 'Yes', 'Unique alphanumeric SKU (updates existing SKU on re-upload)'],
    ['title', 'Yes', 'Product title (3-140 chars)'],
    ['brand', 'No', 'Brand or store name'],
    ['category', 'Yes', categorySlugs.join(', ')],
    ['subcategory', 'No', 'e.g. Shirts, T-Shirts, Kurtis, Sarees, Sneakers, Watches'],
    ['price', 'Yes', 'Positive integer selling price in INR (e.g. 49, 99, 299, 499)'],
    ['mrp', 'No', 'MRP in INR >= selling price (auto-computes discount %)'],
    ['stock', 'Yes', 'Non-negative integer stock quantity'],
    ['sizes', 'No', 'Pipe or comma separated: S|M|L|XL or 6|7|8|9|10'],
    ['colors', 'No', 'Pipe or comma separated: Black|Ivory|Navy'],
    ['variants', 'No', 'Optional explicit variants (auto-generated from sizes & colors if omitted)'],
    ['fulfillment_mode', 'No', 'zasa_managed or seller_managed'],
    ['is_daily_deal', 'No', 'true or false'],
    ['style_group_key', 'No', 'Shared group key so multiple sellers appear in Seller Comparison'],
    ['short_description', 'No', 'Concise product specifications & material details'],
    ['image_url', 'No', 'Primary HTTPS or /uploads/... image path'],
    ['images', 'No', 'Additional gallery URLs separated by pipe (|)'],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 76 }];
  XLSX.utils.book_append_sheet(wb, guideSheet, 'FormatGuide');

  XLSX.writeFile(wb, filename);
}

export function downloadCsvTemplateHeader(filename: string, role: 'admin' | 'seller') {
  const headers = role === 'admin' ? ADMIN_BULK_HEADERS : SELLER_BULK_HEADERS;
  const blob = new Blob([`${headers.join(',')}\n`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
