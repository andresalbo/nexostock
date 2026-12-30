import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from './common/prisma.service.js';
import { AuthController, AuthService, JwtGuard } from './modules/auth/auth.js';
import {
  CatalogController,
  CatalogService,
  ReferenceController,
} from './modules/catalog/catalog.js';
import {
  AnalysisController,
  AnalysisService,
} from './modules/analysis/analysis.js';
import { AppController } from './app.controller.js';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.get('JWT_SECRET', 'dev-only-secret'),
        signOptions: { expiresIn: '30m' },
      }),
    }),
  ],
  controllers: [
    AppController,
    AuthController,
    CatalogController,
    ReferenceController,
    AnalysisController,
  ],
  providers: [
    PrismaService,
    JwtGuard,
    AuthService,
    CatalogService,
    AnalysisService,
  ],
})
export class AppModule {}
