import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Message } from './entities/message.entity';
import { MessageTemplate } from './templates/entities/message-template.entity';
import { Customer } from '../customers/entities/customer.entity';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { TemplatesService } from './templates/templates.service';
import { TemplatesController } from './templates/templates.controller';
import { WhatsAppService } from './channels/whatsapp.service';
import { BaileysService } from './channels/baileys.service';
import { EmailService } from './channels/email.service';

@Module({
  imports: [TypeOrmModule.forFeature([Message, MessageTemplate, Customer])],
  controllers: [MessagesController, TemplatesController],
  providers: [
    MessagesService,
    TemplatesService,
    WhatsAppService,
    BaileysService,
    EmailService,
  ],
  exports: [MessagesService],
})
export class MessagesModule {}
