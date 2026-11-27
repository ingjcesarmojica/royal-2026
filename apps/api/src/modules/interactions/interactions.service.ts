import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Interaction, InteractionType } from './entities/interaction.entity';
import { Customer } from '../customers/entities/customer.entity';
import { CreateInteractionDto } from './dto/create-interaction.dto';

@Injectable()
export class InteractionsService {
  constructor(
    @InjectRepository(Interaction)
    private interactionsRepository: Repository<Interaction>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  async create(dto: CreateInteractionDto, user?: any): Promise<Interaction> {
    if (user && user.role === 'vendedor') {
      const customer = await this.customersRepository.findOne({ where: { id: dto.customerId } });
      if (!customer || (customer as any).ownerId !== user.id) {
        throw new ForbiddenException('Access denied');
      }
    }
    const interaction = this.interactionsRepository.create(dto);
    return this.interactionsRepository.save(interaction);
  }

  async findByCustomer(customerId: string, user?: any): Promise<Interaction[]> {
    if (user && user.role === 'vendedor') {
      const customer = await this.customersRepository.findOne({ where: { id: customerId } });
      if (!customer || (customer as any).ownerId !== user.id) {
        throw new ForbiddenException('Access denied');
      }
    }
    return this.interactionsRepository.find({
      where: { customerId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  async recordStatusChange(
    customerId: string,
    userId: string,
    oldStatusId: string,
    newStatusId: string,
  ): Promise<Interaction> {
    return this.create({
      customerId,
      userId,
      type: InteractionType.CAMBIO_ESTADO,
      content: `Estado cambiado de ${oldStatusId} a ${newStatusId}`,
    });
  }

  async remove(id: string): Promise<void> {
    const interaction = await this.interactionsRepository.findOne({ where: { id } });
    if (!interaction) throw new NotFoundException(`Interaction with ID ${id} not found`);
    await this.interactionsRepository.remove(interaction);
  }
}
