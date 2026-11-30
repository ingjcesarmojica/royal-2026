import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Segment, SegmentRules } from './entities/segment.entity';
import { Customer } from '../customers/entities/customer.entity';

@Injectable()
export class SegmentsService {
  constructor(
    @InjectRepository(Segment)
    private segmentsRepository: Repository<Segment>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  findAll(): Promise<Segment[]> {
    return this.segmentsRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Segment> {
    const segment = await this.segmentsRepository.findOne({ where: { id } });
    if (!segment) throw new NotFoundException('Segmento no encontrado');
    return segment;
  }

  create(name: string, rules: SegmentRules): Promise<Segment> {
    return this.segmentsRepository.save(
      this.segmentsRepository.create({ name, rules: rules || {} }),
    );
  }

  async update(id: string, data: { name?: string; rules?: SegmentRules }): Promise<Segment> {
    const segment = await this.findOne(id);
    Object.assign(segment, data);
    return this.segmentsRepository.save(segment);
  }

  async remove(id: string): Promise<void> {
    await this.segmentsRepository.delete(id);
  }

  // Resuelve los clientes que cumplen las reglas (listas dinámicas)
  async resolve(rules: SegmentRules): Promise<Customer[]> {
    const qb = this.customersRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.status', 'status')
      .leftJoinAndSelect('customer.tags', 'tag');

    const r = rules || {};
    if (r.statusIds && r.statusIds.length > 0) {
      qb.andWhere('customer.status_id IN (:...statusIds)', { statusIds: r.statusIds });
    }
    if (r.sources && r.sources.length > 0) {
      qb.andWhere('customer.source IN (:...sources)', { sources: r.sources });
    }
    if (r.tagIds && r.tagIds.length > 0) {
      qb.andWhere(
        'customer.id IN (SELECT ct.customer_id FROM customer_tags ct WHERE ct.tag_id IN (:...tagIds))',
        { tagIds: r.tagIds },
      );
    }
    return qb.getMany();
  }

  async count(id: string): Promise<{ count: number }> {
    const segment = await this.findOne(id);
    const customers = await this.resolve(segment.rules);
    return { count: customers.length };
  }
}