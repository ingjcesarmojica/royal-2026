import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageChannel, MessageStatus } from './entities/message.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { Customer } from '../customers/entities/customer.entity';
import { MessageTemplate } from './templates/entities/message-template.entity';
import { WhatsAppService } from './channels/whatsapp.service';
import { BaileysService } from './channels/baileys.service';
import { EmailService } from './channels/email.service';
import { randomUUID } from 'crypto';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(MessageTemplate)
    private templatesRepository: Repository<MessageTemplate>,
    private whatsappService: WhatsAppService,
    private baileysService: BaileysService,
    private emailService: EmailService,
  ) {}

  async create(dto: CreateMessageDto, user?: any): Promise<Message> {
    const customer = await this.customersRepository.findOne({
      where: { id: dto.customerId },
    });
    if (!customer) {
      throw new NotFoundException(`Cliente con ID ${dto.customerId} no encontrado`);
    }
    // Aislamiento: un vendedor solo opera sobre sus propios clientes
    if (user && user.role === 'vendedor' && (customer as any).ownerId !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    // Consentimiento: no enviar email a clientes que se dieron de baja
    if (dto.channel === MessageChannel.EMAIL && (customer as any).unsubscribed) {
      const message = this.messagesRepository.create({
        customerId: dto.customerId,
        channel: dto.channel,
        direction: dto.direction,
        status: MessageStatus.FALLIDO,
        payload: {
          content: dto.payload?.content ?? dto.payload?.html ?? '',
          error: 'El cliente se dio de baja (unsubscribe)',
        },
      });
      return this.messagesRepository.save(message);
    }
    // Asegurar token de baja para el enlace de unsubscribe
    if (!(customer as any).unsubscribeToken) {
      (customer as any).unsubscribeToken = randomUUID();
      await this.customersRepository.save(customer as any);
    }

    let template: MessageTemplate | null = null;
    if (dto.templateId) {
      template = await this.templatesRepository.findOne({
        where: { id: dto.templateId },
      });
      if (!template) {
        throw new NotFoundException(`Plantilla con ID ${dto.templateId} no encontrada`);
      }
    }

    const content = String(dto.payload?.content ?? dto.payload?.html ?? '').trim();
    const attachments = Array.isArray(dto.payload?.attachments) ? dto.payload!.attachments : [];
    // WhatsApp permite enviar solo adjuntos (imagen/audio/PDF) sin texto
    const whatsappOnlyMedia =
      dto.channel === MessageChannel.WHATSAPP && attachments.length > 0 && !content;
    if (!content && !whatsappOnlyMedia) {
      throw new BadRequestException('El contenido del mensaje no puede estar vacío');
    }

    const message = this.messagesRepository.create({
      customerId: dto.customerId,
      channel: dto.channel,
      direction: dto.direction,
      templateId: dto.templateId,
      status: MessageStatus.PENDIENTE,
      payload: { ...dto.payload, content },
    });
    const saved = await this.messagesRepository.save(message);

    if (dto.direction !== 'out') {
      return this.messagesRepository.findOne({ where: { id: saved.id } }) as Promise<Message>;
    }

    return this.dispatch(saved, customer, content, template, user?.id);
  }

  private async dispatch(
    message: Message,
    customer: Customer,
    content: string,
    template: MessageTemplate | null,
    userId?: string,
  ): Promise<Message> {
    try {
      const rendered = this.renderTemplate(content, customer, template);
      let providerResponse: any;

      if (message.channel === MessageChannel.WHATSAPP) {
        if (!customer.phone) {
          throw new Error(`El cliente ${customer.fullName} no tiene teléfono registrado`);
        }
        // Adjuntos (imagen/audio/PDF) primero, luego el texto
        const waAttachments: any[] = Array.isArray(message.payload?.attachments)
          ? message.payload.attachments
          : [];
        const results: any[] = [];
        if (userId && this.baileysService.isConnected(userId)) {
          // Envío desde el WhatsApp propio del vendedor (sesión vinculada con QR)
          for (const att of waAttachments) {
            results.push(
              await this.baileysService.sendMedia(userId, customer.phone, att, rendered || undefined),
            );
          }
          if (rendered && waAttachments.length === 0) {
            results.push(await this.baileysService.sendText(userId, customer.phone, rendered));
          }
        } else {
          // Envío con el número de la empresa (Meta Cloud API)
          for (const att of waAttachments) {
            const mediaId = await this.whatsappService.uploadMedia(att);
            const kind = this.whatsappService.mediaKind(att?.contentType);
            results.push(await this.whatsappService.sendMedia(customer.phone, mediaId, kind));
          }
          if (rendered) {
            results.push(await this.whatsappService.sendText(customer.phone, rendered));
          }
        }
        providerResponse = results;
      } else {
        if (!customer.email) {
          throw new Error(`El cliente ${customer.fullName} no tiene email registrado`);
        }
        const subject =
          message.payload?.subject ||
          template?.subject ||
          `Mensaje de ${this.companyName()}`;
        const baseHtml = message.payload?.html ? rendered : undefined;
        // Inyectar pixel de apertura, reescribir enlaces y añadir enlace de baja
        const html = baseHtml
          ? this.buildTrackedHtml(baseHtml, message.id, customer)
          : undefined;
        providerResponse = await this.emailService.send({
          to: customer.email,
          subject,
          text: rendered,
          html,
          attachments: Array.isArray(message.payload?.attachments)
            ? message.payload.attachments
            : undefined,
        });
      }

      message.status = MessageStatus.ENVIADO;
      message.payload = {
        ...message.payload,
        content: rendered,
        provider: message.channel,
        providerResponse,
        sentAt: new Date().toISOString(),
      };
      return await this.messagesRepository.save(message);
    } catch (error: any) {
      this.logger.error(`Fallo al enviar mensaje ${message.id}: ${error?.message}`);
      message.status = MessageStatus.FALLIDO;
      message.payload = {
        ...message.payload,
        content,
        error: error?.message || 'Error desconocido al enviar',
      };
      return await this.messagesRepository.save(message);
    }
  }

  private companyName(): string {
    return process.env.APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'Royal CRM';
  }

  private publicBaseUrl(): string {
    return (
      process.env.PUBLIC_API_URL ||
      `http://localhost:${process.env.PORT || 3001}/api`
    );
  }

  // Inyecta pixel de apertura, reescribe enlaces para tracking y añade enlace de baja
  private buildTrackedHtml(
    html: string,
    messageId: string,
    customer: Customer,
  ): string {
    const base = this.publicBaseUrl();
    let out = html;

    // Reescribir enlaces <a href="http..."> para medir clics
    out = out.replace(
      /<a\s+([^>]*?)href=["'](https?:\/\/[^"']+)["']([^>]*)>/gi,
      (_m, pre, url, post) => {
        const target = `${base}/tracking/click/${messageId}?url=${encodeURIComponent(url)}`;
        return `<a ${pre}href="${target}"${post}>`;
      },
    );

    // Pixel de apertura (1x1)
    const pixel = `<img src="${base}/tracking/open/${messageId}" width="1" height="1" alt="" style="display:block;border:0;outline:none;text-decoration:none;height:1px;width:1px;min-height:1px;" />`;

    // Enlace de baja
    const token = (customer as any).unsubscribeToken;
    const footer = token
      ? `<div style="text-align:center;padding:16px;font-size:12px;color:#9ca3af;">Si no deseas recibir más correos, <a href="${base}/unsubscribe/${token}" style="color:#9ca3af;">date de baja aquí</a>.</div>`
      : '';

    return out + pixel + footer;
  }

  private renderTemplate(
    content: string,
    customer: Customer,
    template: MessageTemplate | null,
  ): string {
    const variables: Record<string, string> = {
      nombre: customer.fullName,
      fullName: customer.fullName,
      empresa: customer.company || '',
      company: customer.company || '',
      email: customer.email || '',
      telefono: customer.phone || '',
      phone: customer.phone || '',
      direccion: customer.address || '',
      address: customer.address || '',
      ...(template?.variables && Array.isArray(template.variables)
        ? (template.variables as unknown as Record<string, string>)
        : {}),
    };

    return content.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_match, key: string) => variables[key] ?? '');
  }

  async findByCustomer(customerId: string, user?: any): Promise<Message[]> {
    if (user && user.role === 'vendedor') {
      const customer = await this.customersRepository.findOne({ where: { id: customerId } });
      if (!customer || (customer as any).ownerId !== user.id) {
        throw new ForbiddenException('Access denied');
      }
    }
    return this.messagesRepository.find({
      where: { customerId },
      relations: ['template'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateStatus(id: string, status: MessageStatus): Promise<Message> {
    const message = await this.messagesRepository.findOne({ where: { id } });
    if (!message) throw new NotFoundException(`Message with ID ${id} not found`);
    message.status = status;
    return this.messagesRepository.save(message);
  }

  async getPendingJobs(): Promise<Message[]> {
    return this.messagesRepository.find({
      where: { status: MessageStatus.PENDIENTE },
      order: { createdAt: 'ASC' },
    });
  }

  async getStats(): Promise<any> {
    const byChannel = await this.messagesRepository
      .createQueryBuilder('message')
      .select('message.channel', 'channel')
      .addSelect('COUNT(*)', 'count')
      .groupBy('message.channel')
      .getRawMany();

    const byStatus = await this.messagesRepository
      .createQueryBuilder('message')
      .select('message.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('message.status')
      .getRawMany();

    return { byChannel, byStatus };
  }

  async getUnreadCount(): Promise<number> {
    return this.messagesRepository
      .createQueryBuilder('message')
      .where('message.direction = :direction', { direction: 'in' })
      .andWhere('message.status != :status', { status: 'leido' })
      .getCount();
  }

  async getChannelsStatus(): Promise<Record<string, any>> {
    return {
      whatsapp: {
        configured: this.whatsappService.configured,
        provider: 'meta-graph-api',
      },
      email: {
        configured:
          this.emailService.provider === 'resend'
            ? Boolean(process.env.RESEND_API_KEY)
            : true,
        provider: this.emailService.provider,
      },
    };
  }
}
