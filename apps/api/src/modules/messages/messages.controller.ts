import { Controller, Get, Post, Put, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { BaileysService } from './channels/baileys.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { MessageStatus } from './entities/message.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(
    private messagesService: MessagesService,
    private baileysService: BaileysService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new message' })
  async create(@Body() dto: CreateMessageDto, @Req() req: any) {
    return this.messagesService.create(dto, req.user);
  }

  @Get('customer/:customerId')
  @ApiOperation({ summary: 'Get messages by customer' })
  async findByCustomer(@Param('customerId') customerId: string, @Req() req: any) {
    return this.messagesService.findByCustomer(customerId, req.user);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update message status' })
  async updateStatus(@Param('id') id: string, @Body('status') status: MessageStatus) {
    return this.messagesService.updateStatus(id, status);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get message statistics' })
  async getStats() {
    return this.messagesService.getStats();
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get count of unread incoming messages' })
  async getUnreadCount() {
    return this.messagesService.getUnreadCount();
  }

  @Get('channels/status')
  @ApiOperation({ summary: 'Get messaging channels configuration status' })
  async getChannelsStatus() {
    return this.messagesService.getChannelsStatus();
  }

  @Get('whatsapp/status')
  @ApiOperation({ summary: 'WhatsApp session status of the current user' })
  async whatsappStatus(@Req() req: any) {
    return this.baileysService.getInfo(req.user.id) || { userId: req.user.id, status: 'cerrado' };
  }

  @Post('whatsapp/connect')
  @ApiOperation({ summary: 'Connect the WhatsApp of the current user (returns QR)' })
  async whatsappConnect(@Req() req: any) {
    return this.baileysService.connect(req.user.id);
  }

  @Get('whatsapp/qr')
  @ApiOperation({ summary: 'Get the QR to link the WhatsApp of the current user' })
  async whatsappQr(@Req() req: any) {
    const info = await this.baileysService.connect(req.user.id);
    return { status: info.status, qr: info.qr, phone: info.phone };
  }

  @Post('whatsapp/disconnect')
  @ApiOperation({ summary: 'Disconnect the WhatsApp of the current user' })
  async whatsappDisconnect(@Req() req: any) {
    await this.baileysService.disconnect(req.user.id);
    return { status: 'cerrado' };
  }
}
