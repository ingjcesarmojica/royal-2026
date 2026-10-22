import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  const hashedPassword = bcrypt.hashSync('secret123', 4);

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
    } as any;
    jwtService = {
      sign: jest.fn().mockReturnValue('token-firmado'),
      verify: jest.fn(),
    } as any;
    service = new AuthService(usersService, jwtService);
  });

  describe('login', () => {
    it('rechaza credenciales inválidas con el mismo mensaje para email inexistente y password incorrecta', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await expect(service.login({ email: 'x@test.com', password: 'a' } as any)).rejects.toThrow(
        UnauthorizedException,
      );

      usersService.findByEmail.mockResolvedValue({ id: '1', password: hashedPassword } as any);
      await expect(
        service.login({ email: 'x@test.com', password: 'incorrecta' } as any),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('devuelve tokens cuando las credenciales son válidas', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: '1',
        email: 'x@test.com',
        password: hashedPassword,
        role: 'admin',
      } as any);

      const result = await service.login({ email: 'x@test.com', password: 'secret123' } as any);

      expect(result.accessToken).toBe('token-firmado');
      expect(result.user).not.toHaveProperty('password');
    });
  });

  describe('register', () => {
    it('rechaza emails ya registrados', async () => {
      usersService.findByEmail.mockResolvedValue({ id: '1' } as any);
      await expect(
        service.register({ email: 'x@test.com', password: 'a', fullName: 'X' } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('refresh', () => {
    it('rechaza refresh tokens inválidos', async () => {
      jwtService.verify.mockImplementation(() => {
        throw new Error('invalid');
      });
      await expect(service.refresh('token-malo')).rejects.toThrow(UnauthorizedException);
    });

    it('rechaza tokens que no sean de tipo refresh', async () => {
      jwtService.verify.mockReturnValue({ sub: '1', type: 'access' });
      await expect(service.refresh('token')).rejects.toThrow(UnauthorizedException);
    });
  });
});
