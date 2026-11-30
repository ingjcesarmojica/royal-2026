import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Campaign,
  CampaignStatus,
} from './entities/campaign.entity';
import { Customer } from '../customers/entities/customer.entity';
import { SegmentsService } from '../segments/segments.service';
import { MessagesService } from '../messages/messages.service';
import { MessageChannel, MessageDirection } from '../messages/entities/message.entity';

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign)
    private campaignsRepository: Repository<Campaign>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    private segmentsService: SegmentsService,
    private messagesService: MessagesService,
  ) {}

  findAll(): Promise<Campaign[]> {
    return this.campaignsRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Campaign> {
    const campaign = await this.campaignsRepository.findOne({ where: { id } });
    if (!campaign) throw new NotFoundException('Campaña no encontrada');
    return campaign;
  }

  async create(data: {
    name: string;
    subject?: string;
    bodyHtml: string;
    segmentId?: string | null;
    tagIds?: string[] | null;
  }): Promise<Campaign> {
    const entity = this.campaignsRepository.create({
      name: data.name,
      subject: data.subject || undefined,
      bodyHtml: data.bodyHtml,
      segmentId: data.segmentId || null,
      tagIds: data.tagIds || null,
      status: CampaignStatus.BORRADOR,
      stats: {},
    } as any) as unknown as Campaign;
    return this.campaignsRepository.save(entity);
  }

  async update(
    id: string,
    data: Partial<{ name: string; subject: string; bodyHtml: string; segmentId: string | null; tagIds: string[] | null }>,
  ): Promise<Campaign> {
    const campaign = await this.campaignsRepository.findOne({ where: { id } });
    if (!campaign) throw new NotFoundException('Campaña no encontrada');
    Object.assign(campaign, data);
    return this.campaignsRepository.save(campaign);
  }

  async remove(id: string): Promise<void> {
    await this.campaignsRepository.delete(id);
  }

  // Estimar destinatarios sin enviar
  async audience(id: string): Promise<{ count: number }> {
    const campaign = await this.campaignsRepository.findOne({ where: { id } });
    if (!campaign) throw new NotFoundException('Campaña no encontrada');
    const recipients = await this.resolveAudience(campaign);
    return { count: recipients.length };
  }

  // Enviar la campaña a todos los destinatarios
  async send(id: string): Promise<Campaign> {
    const campaign = await this.campaignsRepository.findOne({ where: { id } });
    if (!campaign) throw new NotFoundException('Campaña no encontrada');
    if (campaign.status === CampaignStatus.ENVIADA) return campaign;

    campaign.status = CampaignStatus.ENVIANDO;
    await this.campaignsRepository.save(campaign);

    const recipients = await this.resolveAudience(campaign);
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const customer of recipients) {
      if (!customer.email || (customer as any).unsubscribed) {
        skipped += 1;
        continue;
      }
      try {
        const subject = this.renderVars(campaign.subject || campaign.name, customer);
        const content = this.renderVars(campaign.bodyHtml, customer);
        await this.messagesService.create(
          {
            customerId: customer.id,
            channel: MessageChannel.EMAIL,
            direction: MessageDirection.OUT,
            payload: { subject, content, html: true },
          } as any,
          { role: 'admin' },
        );
        sent += 1;
      } catch {
        failed += 1;
      }
    }

    campaign.status = CampaignStatus.ENVIADA;
    campaign.stats = { sent, failed, skipped, total: recipients.length };
    return this.campaignsRepository.save(campaign);
  }

  private async resolveAudience(campaign: Campaign): Promise<Customer[]> {
    if (campaign.segmentId) {
      const segment = await this.segmentsService.findOne(campaign.segmentId);
      return this.segmentsService.resolve(segment.rules);
    }
    const qb = this.customersRepository
      .createQueryBuilder('customer')
      .leftJoinAndSelect('customer.tags', 'tag');
    if (campaign.tagIds && campaign.tagIds.length > 0) {
      qb.where(
        'customer.id IN (SELECT ct.customer_id FROM customer_tags ct WHERE ct.tag_id IN (:...tagIds))',
        { tagIds: campaign.tagIds },
      );
    }
    return qb.getMany();
  }

  private renderVars(content: string, customer: Customer): string {
    const vars: Record<string, string> = {
      nombre: customer.fullName,
      fullName: customer.fullName,
      empresa: customer.company || '',
      company: customer.company || '',
      email: customer.email || '',
    };
    return content.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_m, key: string) => vars[key] ?? '');
  }
}