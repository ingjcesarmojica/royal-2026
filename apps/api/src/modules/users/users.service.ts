import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { MAX_ACTIVE_USERS } from '@royal-crm/shared';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  private sanitize(user: User): User {
    const copy = { ...user };
    delete (copy as any).password;
    return copy;
  }

  async create(dto: CreateUserDto): Promise<User> {
    const activeCount = await this.usersRepository.count({ where: { active: true } });
    if (activeCount >= MAX_ACTIVE_USERS) {
      throw new BadRequestException(`Maximum of ${MAX_ACTIVE_USERS} active users reached`);
    }

    // USR-03: evitar correos duplicados (case-insensitive)
    const existing = await this.usersRepository
      .createQueryBuilder('u')
      .where('LOWER(u.email) = LOWER(:email)', { email: dto.email })
      .getOne();
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese correo');
    }

    const user = this.usersRepository.create({
      ...dto,
      password: dto.password ? await bcrypt.hash(dto.password, 10) : undefined,
    });
    const saved = await this.usersRepository.save(user);
    return this.sanitize(saved);
  }

  async findAll(): Promise<User[]> {
    const users = await this.usersRepository.find({ order: { createdAt: 'DESC' } });
    return users.map((u) => this.sanitize(u));
  }

  async findActive(): Promise<User[]> {
    const users = await this.usersRepository.find({
      where: { active: true },
      order: { fullName: 'ASC' },
    });
    return users.map((u) => this.sanitize(u));
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return this.sanitize(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);

    // USR-09: no dejar el sistema sin administrador
    const removesAdmin =
      (dto.role !== undefined && dto.role !== 'admin' && user.role === 'admin') ||
      (dto.active === false && user.role === 'admin');
    if (removesAdmin) {
      const activeAdmins = await this.usersRepository.count({
        where: { role: 'admin' as any, active: true },
      });
      if (activeAdmins <= 1) {
        throw new BadRequestException('No se puede quitar el rol o desactivar al único administrador');
      }
    }

    Object.assign(user, {
      ...dto,
      ...(dto.password ? { password: await bcrypt.hash(dto.password, 10) } : {}),
    });
    const saved = await this.usersRepository.save(user);
    return this.sanitize(saved);
  }

  async deactivate(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);

    // USR-09: no desactivar al único administrador
    if (user.role === 'admin') {
      const activeAdmins = await this.usersRepository.count({
        where: { role: 'admin' as any, active: true },
      });
      if (activeAdmins <= 1) {
        throw new BadRequestException('No se puede desactivar al único administrador');
      }
    }

    user.active = false;
    const saved = await this.usersRepository.save(user);
    return this.sanitize(saved);
  }
}
