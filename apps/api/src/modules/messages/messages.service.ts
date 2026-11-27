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
import { EmailService } from './channels/email.service';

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
    if (!content) {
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

    return this.dispatch(saved, customer, content, template);
  }

  private async dispatch(
    message: Message,
    customer: Customer,
    content: string,
    template: MessageTemplate | null,
  ): Promise<Message> {
    try {
      const rendered = this.renderTemplate(content, customer, template);
      let providerResponse: any;

      if (message.channel === MessageChannel.WHATSAPP) {
        if (!customer.phone) {
          throw new Error(`El cliente ${customer.fullName} no tiene teléfono registrado`);
        }
        providerResponse = await this.whatsappService.sendText(customer.phone, rendered);
      } else {
        if (!customer.email) {
          throw new Error(`El cliente ${customer.fullName} no tiene email registrado`);
        }
        const subject =
          message.payload?.subject ||
          template?.subject ||
          `Mensaje de ${this.companyName()}`;
        const html = message.payload?.html ? rendered : undefined;
        providerResponse = await this.emailService.send({
          to: customer.email,
          subject,
          text: rendered,
          html,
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
