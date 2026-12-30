import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import type {
  AnalysisResult,
  PaginatedProducts,
  ProductRow,
  ReferenceItem,
} from '@nexostock/api-contract';
const API = '/api/v1';
type Filters = {
  query: string;
  categoryId: string;
  supplierId: string;
  warehouseId: string;
  status: string;
  stockMin: string;
  stockMax: string;
  sort: string;
  direction: 'asc' | 'desc';
  page: number;
  size: number;
};
@Component({
  selector: 'app-main-page',
  imports: [
    FormsModule,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatProgressBarModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './main-page.html',
  styleUrl: './main-page.scss',
})
export class MainPage {
  private http = inject(HttpClient);
  filters: Filters = {
    query: '',
    categoryId: '',
    supplierId: '',
    warehouseId: '',
    status: '',
    stockMin: '',
    stockMax: '',
    sort: 'updatedAt',
    direction: 'desc',
    page: 1,
    size: 50,
  };
  products = signal<ProductRow[]>([]);
  meta = signal<PaginatedProducts['meta'] | null>(null);
  categories = signal<ReferenceItem[]>([]);
  suppliers = signal<ReferenceItem[]>([]);
  warehouses = signal<ReferenceItem[]>([]);
  loading = signal(false);
  error = signal('');
  selected = signal(new Set<string>());
  readonly analysisSize = 300000;
  readonly analysisDurationMs = 10000;
  analysisOpen = signal(false);
  analysisProgress = signal(0);
  analysisResult = signal<AnalysisResult | null>(null);
  analysisMs = signal(0);
  analysisRunning = signal(false);
  worker?: Worker;
  pages = computed(() => this.meta()?.pages ?? 0);
  constructor() {
    this.init();
  }
  logout() {
    localStorage.removeItem('nexostock-token');
    location.replace('/welcome');
  }
  private init() {
    const params = new URLSearchParams(location.search);
    for (const k of Object.keys(this.filters) as (keyof Filters)[]) {
      const v = params.get(k);
      if (v !== null)
        (this.filters as Record<string, unknown>)[k] = k === 'page' || k === 'size' ? Number(v) : v;
    }
    this.loadRefs();
    this.load();
  }
  private loadRefs() {
    this.http.get<ReferenceItem[]>(`${API}/categories`).subscribe((v) => this.categories.set(v));
    this.http.get<ReferenceItem[]>(`${API}/suppliers`).subscribe((v) => this.suppliers.set(v));
    this.http.get<ReferenceItem[]>(`${API}/warehouses`).subscribe((v) => this.warehouses.set(v));
  }
  load(reset = false) {
    if (reset) this.filters.page = 1;
    const params = new URLSearchParams();
    Object.entries(this.filters).forEach(([k, v]) => {
      if (v !== '' && v != null) params.set(k, String(v));
    });
    history.replaceState(null, '', `${location.pathname}?${params}`);
    this.loading.set(true);
    this.error.set('');
    this.http.get<PaginatedProducts>(`${API}/products?${params}`).subscribe({
      next: (r) => {
        this.products.set(r.data);
        this.meta.set(r.meta);
        this.loading.set(false);
        this.selected.set(new Set());
      },
      error: (e) => {
        this.error.set(e.error?.message ?? 'No se pudo cargar el catálogo');
        this.loading.set(false);
      },
    });
  }
  sort(field: string) {
    if (this.filters.sort === field)
      this.filters.direction = this.filters.direction === 'asc' ? 'desc' : 'asc';
    else {
      this.filters.sort = field;
      this.filters.direction = 'asc';
    }
    this.load();
  }
  page(delta: number) {
    const page = this.filters.page + delta;
    if (page > 0 && page <= this.pages()) {
      this.filters.page = page;
      this.load();
    }
  }
  toggle(id: string) {
    const next = new Set(this.selected());
    next.has(id) ? next.delete(id) : next.add(id);
    this.selected.set(next);
  }
  togglePage() {
    this.selected.set(
      this.selected().size === this.products().length
        ? new Set()
        : new Set(this.products().map((p) => p.id)),
    );
  }
  runAnalysis() {
    this.cancelAnalysis(false);
    this.analysisProgress.set(0);
    this.analysisResult.set(null);
    this.analysisRunning.set(true);
    this.analysisOpen.set(true);
    const started = performance.now();
    this.worker = new Worker(new URL('../../analysis.worker', import.meta.url));
    this.worker.onmessage = ({ data }) => {
      if (data.type === 'progress') this.analysisProgress.set(data.value);
      else {
        this.analysisResult.set(data.result);
        this.analysisMs.set(Math.round(performance.now() - started));
        this.analysisProgress.set(100);
        this.worker?.terminate();
        this.worker = undefined;
        this.analysisRunning.set(false);
      }
    };
    this.worker.postMessage({
      count: this.analysisSize,
      seed: 42,
      durationMs: this.analysisDurationMs,
    });
  }
  cancelAnalysis(reset = true) {
    this.worker?.terminate();
    this.worker = undefined;
    this.analysisRunning.set(false);
    if (reset) {
      this.analysisProgress.set(0);
      this.analysisOpen.set(false);
    }
  }
  closeAnalysis() {
    this.analysisOpen.set(false);
  }
}
