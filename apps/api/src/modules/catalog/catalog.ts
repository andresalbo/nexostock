import {
  BadRequestException,
  Controller,
  Get,
  Injectable,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service.js';
import { JwtGuard } from '../auth/auth.js';
const sorts = ['sku', 'name', 'stock', 'unitPrice', 'updatedAt'] as const;
@Injectable()
export class CatalogService {
  constructor(private db: PrismaService) {}
  async list(q: Record<string, string | undefined>) {
    const page = Math.max(1, Number(q.page) || 1),
      size = Math.min(200, Math.max(1, Number(q.size) || 50)),
      stockMin =
        q.stockMin == null || q.stockMin === ''
          ? undefined
          : Number(q.stockMin),
      stockMax =
        q.stockMax == null || q.stockMax === ''
          ? undefined
          : Number(q.stockMax);
    if (
      (stockMin !== undefined &&
        (!Number.isInteger(stockMin) || stockMin < 0)) ||
      (stockMax !== undefined &&
        (!Number.isInteger(stockMax) || stockMax < 0)) ||
      (stockMin !== undefined && stockMax !== undefined && stockMin > stockMax)
    )
      throw new BadRequestException({
        code: 'INVALID_FILTER',
        message: 'stockMin must be lower than stockMax',
        details: [],
      });
    const sort = sorts.includes(q.sort as never) ? q.sort! : 'updatedAt',
      direction = q.direction === 'asc' ? 'asc' : 'desc',
      query = q.query?.trim().slice(0, 100);
    const where = {
      ...(query && {
        OR: [
          { sku: { contains: query, mode: 'insensitive' as const } },
          { name: { contains: query, mode: 'insensitive' as const } },
        ],
      }),
      ...(q.categoryId && { categoryId: q.categoryId }),
      ...(q.supplierId && { supplierId: q.supplierId }),
      ...(q.warehouseId && { warehouseId: q.warehouseId }),
      ...(q.status && {
        status: q.status as 'ACTIVE' | 'PAUSED' | 'DISCONTINUED',
      }),
      ...((stockMin !== undefined || stockMax !== undefined) && {
        stock: { gte: stockMin, lte: stockMax },
      }),
    };
    const started = performance.now(),
      [data, total] = await this.db.$transaction([
        this.db.product.findMany({
          where,
          include: { category: true, supplier: true, warehouse: true },
          orderBy: { [sort]: direction },
          skip: (page - 1) * size,
          take: size,
        }),
        this.db.product.count({ where }),
      ]);
    return {
      data,
      meta: {
        page,
        size,
        total,
        pages: Math.ceil(total / size),
        durationMs: Math.round(performance.now() - started),
      },
    };
  }
  byId(id: string) {
    return this.db.product.findUniqueOrThrow({
      where: { id },
      include: { category: true, supplier: true, warehouse: true },
    });
  }
}
@UseGuards(JwtGuard)
@Controller('products')
export class CatalogController {
  constructor(private catalog: CatalogService) {}
  @Get() list(@Query() q: Record<string, string | undefined>) {
    return this.catalog.list(q);
  }
  @Get(':id') one(@Param('id') id: string) {
    return this.catalog.byId(id);
  }
}
@UseGuards(JwtGuard)
@Controller()
export class ReferenceController {
  constructor(private db: PrismaService) {}
  @Get('categories') categories() {
    return this.db.category.findMany({ orderBy: { name: 'asc' } });
  }
  @Get('suppliers') suppliers() {
    return this.db.supplier.findMany({ orderBy: { name: 'asc' } });
  }
  @Get('warehouses') warehouses() {
    return this.db.warehouse.findMany({ orderBy: { name: 'asc' } });
  }
}
