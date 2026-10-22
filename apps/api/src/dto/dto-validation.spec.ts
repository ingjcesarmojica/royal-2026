import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginDto } from '../modules/auth/dto/login.dto';
import { CreateCustomerDto } from '../modules/customers/dto/create-customer.dto';
import { CreateInteractionDto } from '../modules/interactions/dto/create-interaction.dto';

describe('Validación de DTOs', () => {
  describe('LoginDto', () => {
    it('acepta credenciales válidas', async () => {
      const dto = plainToInstance(LoginDto, { email: 'admin@test.com', password: 'x' });
      expect(await validate(dto)).toHaveLength(0);
    });

    it('rechaza un email inválido', async () => {
      const dto = plainToInstance(LoginDto, { email: 'no-es-email', password: 'x' });
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe('email');
    });

    it('rechaza campos no declarados', async () => {
      const dto = plainToInstance(LoginDto, {
        email: 'admin@test.com',
        password: 'x',
        role: 'admin',
      });
      const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('CreateCustomerDto', () => {
    it('requiere fullName', async () => {
      const dto = plainToInstance(CreateCustomerDto, { email: 'a@b.com' });
      const errors = await validate(dto);
      expect(errors.map((e) => e.property)).toContain('fullName');
    });

    it('acepta un cliente mínimo válido', async () => {
      const dto = plainToInstance(CreateCustomerDto, { fullName: 'Cliente Test' });
      expect(await validate(dto)).toHaveLength(0);
    });
  });

  describe('CreateInteractionDto', () => {
    it('userId es opcional (se toma de la sesión)', async () => {
      const dto = plainToInstance(CreateInteractionDto, {
        customerId: '3f1a2b7c-1111-4222-8333-444455556666',
        type: 'llamada',
      });
      expect(await validate(dto)).toHaveLength(0);
    });

    it('rechaza un tipo de interacción desconocido', async () => {
      const dto = plainToInstance(CreateInteractionDto, {
        customerId: '3f1a2b7c-1111-4222-8333-444455556666',
        type: 'tipo-inexistente',
      });
      const errors = await validate(dto);
      expect(errors.map((e) => e.property)).toContain('type');
    });

    it('rechaza un userId que no sea UUID', async () => {
      const dto = plainToInstance(CreateInteractionDto, {
        customerId: '3f1a2b7c-1111-4222-8333-444455556666',
        type: 'nota',
        userId: 'no-uuid',
      });
      const errors = await validate(dto);
      expect(errors.map((e) => e.property)).toContain('userId');
    });
  });
});
