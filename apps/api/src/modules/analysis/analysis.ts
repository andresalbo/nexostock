import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service.js';
import { CurrentUser, JwtGuard, type Identity } from '../auth/auth.js';
@Injectable()
export class AnalysisService {
  constructor(private db: PrismaService) {}
  create(
    userId: string,
    b: { filters?: object; mode?: 'MAIN_THREAD' | 'WEB_WORKER' },
  ) {
    return this.db.analysisRun.create({
      data: {
        userId,
        filterSnapshot: b.filters ?? {},
        mode: b.mode ?? 'WEB_WORKER',
      },
    });
  }
  complete(
    id: string,
    userId: string,
    b: {
      durationMs: number;
      processedCount: number;
      result: object;
      status?: 'COMPLETED' | 'CANCELLED';
    },
  ) {
    return this.db.analysisRun.update({
      where: { id, userId },
      data: {
        durationMs: b.durationMs,
        processedCount: b.processedCount,
        result: b.result,
        status: b.status ?? 'COMPLETED',
      },
    });
  }
  list(userId: string, limit: number) {
    return this.db.analysisRun.findMany({
      where: { userId },
      take: Math.min(20, Math.max(1, limit || 20)),
      orderBy: { createdAt: 'desc' },
    });
  }
}
@UseGuards(JwtGuard)
@Controller('analyses')
export class AnalysisController {
  constructor(private service: AnalysisService) {}
  @Post() create(
    @CurrentUser() u: Identity,
    @Body() b: { filters?: object; mode?: 'MAIN_THREAD' | 'WEB_WORKER' },
  ) {
    return this.service.create(u.sub, b);
  }
  @Patch(':id/complete') complete(
    @Param('id') id: string,
    @CurrentUser() u: Identity,
    @Body()
    b: {
      durationMs: number;
      processedCount: number;
      result: object;
      status?: 'COMPLETED' | 'CANCELLED';
    },
  ) {
    return this.service.complete(id, u.sub, b);
  }
  @Get() list(@CurrentUser() u: Identity, @Query('limit') l: string) {
    return this.service.list(u.sub, Number(l));
  }
}
