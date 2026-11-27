import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { User, AuthProvider, UserRole } from '../users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.usersService.create({
      ...dto,
      // Seguridad: el registro público nunca puede crear administradores
      role: UserRole.VENDEDOR,
      password: hashedPassword,
      authProvider: AuthProvider.PASSWORD,
    });

    return this.generateTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.password) {
      // Mensaje genérico: no revela si el correo existe
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!(user as any).active) {
      // Usuario desactivado: mismo mensaje genérico
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      // Mensaje genérico para no exponer el hash ni la contraseña
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.generateTokens(user);
  }

  async validateOAuthUser(profile: any, provider: 'google' | 'microsoft') {
    const email =
      provider === 'google' ? profile?.email : profile?.email || profile?.emails?.[0]?.value;
    const displayName = profile?.displayName || email;

    if (!email) {
      throw new UnauthorizedException('El proveedor OAuth no devolvió un email válido');
    }

    let user = await this.usersService.findByEmail(email);

    if (!user) {
      user = await this.usersService.create({
        fullName: displayName,
        email,
        authProvider: provider,
        authProviderId: profile.id,
      } as any);
    } else if (!(user as any).active) {
      throw new UnauthorizedException('Usuario inactivo');
    }

    return this.generateTokens(user);
  }

  async refresh(refreshToken: string): Promise<any> {
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken);
    } catch {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Token no válido para refrescar sesión');
    }

    const user = await this.usersService.findOne(payload.sub);
    if (!user || !(user as any).active) {
      throw new UnauthorizedException('Usuario inexistente o inactivo');
    }

    return this.generateTokens(user);
  }

  private generateTokens(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(
      { ...payload, type: 'refresh' },
      { expiresIn: process.env.JWT_REFRESH_EXPIRATION || '7d' },
    );

    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
      accessToken,
      refreshToken,
    };
  }
}
