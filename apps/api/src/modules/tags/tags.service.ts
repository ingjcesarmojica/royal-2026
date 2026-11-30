import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from './entities/tag.entity';
import { Customer } from '../customers/entities/customer.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private tagsRepository: Repository<Tag>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  findAll(): Promise<Tag[]> {
    return this.tagsRepository.find({ order: { name: 'ASC' } });
  }

  async create(name: string, color?: string): Promise<Tag> {
    const tag = this.tagsRepository.create({ name, color: color || '#3b82f6' });
    return this.tagsRepository.save(tag);
  }

  async update(id: string, data: { name?: string; color?: string }): Promise<Tag> {
    const tag = await this.tagsRepository.findOne({ where: { id } });
    if (!tag) throw new NotFoundException('Etiqueta no encontrada');
    Object.assign(tag, data);
    return this.tagsRepository.save(tag);
  }

  async remove(id: string): Promise<void> {
    const tag = await this.tagsRepository.findOne({ where: { id } });
    if (!tag) throw new NotFoundException('Etiqueta no encontrada');
    await this.tagsRepository.remove(tag);
  }

  // Asignar etiquetas a un cliente (reemplaza las actuales)
  async assignToCustomer(customerId: string, tagIds: string[]): Promise<Customer> {
    const customer = await this.customersRepository.findOne({
      where: { id: customerId },
      relations: ['tags'],
    });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    const tags = tagIds.length
      ? await this.tagsRepository.findByIds(tagIds)
      : [];
    customer.tags = tags;
    return this.customersRepository.save(customer);
  }
}