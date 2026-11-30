import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Response } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Message } from '../messages/entities/message.entity';
import { Customer } from '../customers/entities/customer.entity';

// 1x1 pixel transparente GIF
const TRACKING_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
);

@ApiTags('Tracking (público)')
@Controller()
export class TrackingController {
  constructor(
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  @Get('tracking/open/:id')
  @ApiOperation({ summary: 'Pixel de apertura de email' })
  async open(@Param('id') id: string, @Res() res: Response) {
    try {
      await this.messagesRepository
        .createQueryBuilder()
        .update(Message)
        .set({ openedAt: new Date() })
        .where('id = :id AND opened_at IS NULL', { id })
        .execute();
    } catch {
      // ignore
    }
    res.set('Content-Type', 'image/gif');
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.send(TRACKING_GIF);
  }

  @Get('tracking/click/:id')
  @ApiOperation({ summary: 'Redirección con conteo de clics' })
  async click(
    @Param('id') id: string,
    @Query('url') url: string,
    @Res() res: Response,
  ) {
    try {
      const message = await this.messagesRepository.findOne({ where: { id } });
      if (message) {
        message.clicks = (message.clicks || 0) + 1;
        await this.messagesRepository.save(message);
      }
    } catch {
      // ignore
    }
    const target = url && /^https?:\/\//i.test(url) ? url : '/';
    res.redirect(302, target);
  }

  @Get('unsubscribe/:token')
  @ApiOperation({ summary: 'Darse de baja de emails' })
  async unsubscribe(@Param('token') token: string, @Res() res: Response) {
    const customer = await this.customersRepository.findOne({
      where: { unsubscribeToken: token },
    });
    if (customer) {
      customer.unsubscribed = true;
      await this.customersRepository.save(customer);
    }
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cancelar suscripción</title></head>
<body style="font-family:Arial,sans-serif;background:#f9fafb;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;">
  <div style="background:#fff;padding:40px;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.08);text-align:center;max-width:420px;">
    <h2 style="color:#7c3aed;margin-top:0;">Suscripción cancelada</h2>
    <p style="color:#374151;">Tu correo se ha eliminado de nuestra lista. No recibirás más mensajes.</p>
  </div>
</body></html>`);
  }
}