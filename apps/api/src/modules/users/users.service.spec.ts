import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MAX_ACTIVE_USERS } from '@royal-crm/shared';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

describe('UsersService', () => {
  let service: UsersService;
  const repository = {
    count: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: repository },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('rechaza crear usuarios cuando se alcanza el máximo activo', async () => {
    repository.count.mockResolvedValue(MAX_ACTIVE_USERS);

    await expect(
      service.create({ email: 'nuevo@test.com', fullName: 'Nuevo', password: 'x' } as any),
    ).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('no devuelve el password al listar usuarios', async () => {
    repository.find.mockResolvedValue([
      { id: '1', email: 'a@test.com', password: 'hash-secreto' },
    ]);

    const users = await service.findAll();
    expect(users[0]).not.toHaveProperty('password');
  });

  it('no devuelve el password al consultar por id', async () => {
    repository.findOne.mockResolvedValue({
      id: '1',
      email: 'a@test.com',
      password: 'hash-secreto',
    });

    const user = await service.findOne('1');
    expect(user).not.toHaveProperty('password');
  });

  it('lanza NotFoundException si el usuario no existe', async () => {
    repository.findOne.mockResolvedValue(null);
    await expect(service.findOne('faltante')).rejects.toThrow(NotFoundException);
  });

  it('desactiva (no elimina) usuarios', async () => {
    const user = { id: '1', email: 'a@test.com', active: true };
    repository.findOne.mockResolvedValue(user);
    repository.save.mockImplementation(async (u: any) => u);

    const result = await service.deactivate('1');
    expect(result.active).toBe(false);
    expect(repository.save).toHaveBeenCalled();
  });
});
