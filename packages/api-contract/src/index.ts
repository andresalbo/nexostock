export type ProductStatus = "ACTIVE" | "PAUSED" | "DISCONTINUED";
export type Role = "OPERATOR" | "ADMIN";
export interface ProductRow {
  id: string;
  sku: string;
  name: string;
  category: { id: string; name: string };
  supplier: { id: string; name: string };
  warehouse: { id: string; name: string };
  stock: number;
  reservedStock: number;
  unitPrice: string;
  status: ProductStatus;
  updatedAt: string;
}
export interface PaginatedProducts {
  data: ProductRow[];
  meta: {
    page: number;
    size: number;
    total: number;
    pages: number;
    durationMs: number;
  };
}
export interface ReferenceItem {
  id: string;
  code?: string;
  name: string;
  region?: string;
}
export interface AnalysisResult {
  totalValue: number;
  outOfStock: number;
  lowStock: number;
  byCategory: Record<string, number>;
  byWarehouse: Record<string, number>;
  topTen: Array<{ sku: string; name: string; value: number }>;
}
