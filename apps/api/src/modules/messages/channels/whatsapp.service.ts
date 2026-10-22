import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { requestJson } from './http.util';

@Injectable()
export class WhatsAppService {
  constructor(private config: ConfigService) {}

  get configured(): boolean {
    return Boolean(
      this.config.get('WHATSAPP_PHONE_NUMBER_ID') && this.config.get('WHATSAPP_ACCESS_TOKEN'),
    );
  }

  async sendText(to: string, text: string): Promise<any> {
    if (!this.configured) {
      throw new Error(
        'WhatsApp no configurado: defina WHATSAPP_PHONE_NUMBER_ID y WHATSAPP_ACCESS_TOKEN en .env',
      );
    }

    const baseUrl = this.config.get('WHATSAPP_API_URL', 'https://graph.facebook.com/v18.0');
    const phoneId = this.config.get('WHATSAPP_PHONE_NUMBER_ID');
    const phone = to.replace(/\D/g, '');

    if (phone.length < 7) {
      throw new Error(`Número de WhatsApp inválido: "${to}"`);
    }

    const res = await requestJson(`${baseUrl}/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.get('WHATSAPP_ACCESS_TOKEN')}`,
      },
      body: {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phone,
        type: 'text',
        text: { preview_url: false, body: text },
      },
    });

    if (res.status >= 400) {
      const detail = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
      throw new Error(`WhatsApp API ${res.status}: ${detail}`);
    }

    return res.body;
  }
}
