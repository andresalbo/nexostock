import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Injectable,
  Post,
  UnauthorizedException,
  UseGuards,
  createParamDecorator,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import type { Request } from 'express';
import { PrismaService } from '../../common/prisma.service.js';
export type Identity = {
  sub: string;
  email: string;
  role: 'OPERATOR' | 'ADMIN';
};
export const CurrentUser = createParamDecorator(
  (_d, c) =>
    (c.switchToHttp().getRequest() as Request & { user: Identity }).user,
);
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private jwt: JwtService) {}
  async canActivate(c: ExecutionContext) {
    const req = c.switchToHttp().getRequest<Request & { user: Identity }>(),
      token = req.headers.authorization?.replace(/^Bearer /, '');
    if (!token) throw new UnauthorizedException();
    try {
      req.user = await this.jwt.verifyAsync<Identity>(token);
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
@Injectable()
export class AuthService {
  constructor(
    private db: PrismaService,
    private jwt: JwtService,
  ) {}
  async login(email: string, password: string) {
    const user = await this.db.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!user?.enabled || !(await compare(password, user.passwordHash)))
      throw new UnauthorizedException('Credenciales inválidas');
    const identity: Identity = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return { accessToken: await this.jwt.signAsync(identity), user: identity };
  }
}
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}
  @Post('login') login(@Body() body: { email?: string; password?: string }) {
    if (!body.email || !body.password)
      throw new UnauthorizedException('Email y contraseña son obligatorios');
    return this.auth.login(body.email, body.password);
  }
  @UseGuards(JwtGuard) @Get('me') me(@CurrentUser() user: Identity) {
    return user;
  }
}
