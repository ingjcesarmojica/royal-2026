import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CustomerStatus } from '../statuses/entities/customer-status.entity';
import { Quote } from '../quotes/entities/quote.entity';
import { Message } from '../messages/entities/message.entity';
import { Interaction } from '../interactions/entities/interaction.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(CustomerStatus)
    private statusesRepository: Repository<CustomerStatus>,
    @InjectRepository(Quote)
    private quotesRepository: Repository<Quote>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(Interaction)
    private interactionsRepository: Repository<Interaction>,
  ) {}

  private async defaultStatusId(): Promise<string | undefined> {
    // Estado por defecto: "Por contactar" (menor order)
    const [status] = await this.statusesRepository.find({ order: { order: 'ASC' }, take: 1 });
    return status ? String(status.id) : undefined;
  }

  async create(dto: CreateCustomerDto): Promise<Customer> {
    // CLI-04: evitar correos duplicados (case-insensitive)
    if (dto.email) {
      const existing = await this.customersRepository
        .createQueryBuilder('c')
        .where('LOWER(c.email) = LOWER(:email)', { email: dto.email })
        .getOne();
      if (existing) {
        throw new ConflictException('Ya existe un cliente con ese correo');
      }
    }
    // CLI-01/PIP-02: asignar estado por defecto si no viene
    const data: any = { ...dto };
    if (!data.statusId) {
      data.statusId = await this.defaultStatusId();
    }
    const customer = this.customersRepository.create(data as Partial<Customer>);
    return this.customersRepository.save(customer);
  }

  async findAll(filters?: { search?: string; statusId?: string; ownerId?: string }): Promise<Customer[]> {
    const where: any = {};

    if (filters?.statusId) {
      where.statusId = filters.statusId;
    }

    if (filters?.ownerId) {
      where.ownerId = filters.ownerId;
    }

    if (filters?.search) {
      where.fullName = Like(`%${filters.search}%`);
    }

    return this.customersRepository.find({
      where,
      relations: ['owner', 'status'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Customer> {
    const customer = await this.customersRepository.findOne({
      where: { id },
      relations: ['owner', 'status', 'interactions', 'messages', 'tags'],
    });
    if (!customer) throw new NotFoundException(`Customer with ID ${id} not found`);
    return customer;
  }

  async update(id: string, dto: UpdateCustomerDto): Promise<Customer> {
    const customer = await this.findOne(id);
    // Separar FK (statusId/ownerId) para aplicarlas con update directo y evitar
    // que la relación cargada sobrescriba el cambio en el save.
    const { statusId, ownerId, ...rest } = dto as any;
    Object.assign(customer, rest);
    await this.customersRepository.save(customer);
    if (statusId !== undefined) await this.customersRepository.update(id, { statusId });
    if (ownerId !== undefined) await this.customersRepository.update(id, { ownerId });
    return this.findOne(id);
  }

  async updateStatus(id: string, statusId: string): Promise<Customer> {
    await this.findOne(id);
    // update directo para no sobrescribir el FK con la relación cargada
    await this.customersRepository.update(id, { statusId });
    return this.findOne(id);
  }

  async assignOwner(id: string, ownerId: string): Promise<Customer> {
    await this.findOne(id);
    await this.customersRepository.update(id, { ownerId });
    return this.findOne(id);
  }

  async bulkReassign(fromOwnerId: string | null, toOwnerId: string): Promise<{ affected: number }> {
    const qb = this.customersRepository
      .createQueryBuilder()
      .update(Customer)
      .set({ ownerId: toOwnerId });

    if (fromOwnerId) {
      qb.where('owner_id = :fromOwnerId', { fromOwnerId });
    } else {
      qb.where('owner_id IS NULL');
    }

    const result = await qb.execute();
    return { affected: result.affected || 0 };
  }

  async remove(id: string): Promise<void> {
    const customer = await this.findOne(id);
    // CLI-09: no permitir borrar si tiene cotizaciones
    const quotes = await this.quotesRepository.count({ where: { customerId: id } });
    if (quotes > 0) {
      throw new ConflictException(
        `No se puede eliminar el cliente porque tiene ${quotes} cotización(es) asociadas`,
      );
    }
    // Eliminar dependencias (mensajes e interacciones) para no chocar con FK
    await this.messagesRepository.delete({ customerId: id });
    await this.interactionsRepository.delete({ customerId: id });
    await this.customersRepository.remove(customer);
  }

  async getStats(ownerId?: string): Promise<any> {
    const where = ownerId ? { ownerId } : {};
    const total = await this.customersRepository.count({ where });
    const byStatus = await this.customersRepository
      .createQueryBuilder('customer')
      .select('customer.status_id', 'statusId')
      .addSelect('COUNT(*)', 'count')
      .where(ownerId ? 'customer.owner_id = :ownerId' : '1=1', { ownerId })
      .groupBy('customer.status_id')
      .getRawMany();

    return { total, byStatus };
  }

  async getStatsByOwner(): Promise<any[]> {
    return this.customersRepository
      .createQueryBuilder('customer')
      .leftJoin('customer.owner', 'owner')
      .select('owner.id', 'userId')
      .addSelect('owner.full_name', 'vendedor')
      .addSelect('COUNT(customer.id)', 'count')
      .groupBy('owner.id')
      .addGroupBy('owner.full_name')
      .getRawMany();
  }
}
