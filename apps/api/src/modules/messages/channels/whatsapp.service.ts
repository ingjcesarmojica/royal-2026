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
    const phone = this.normalizePhone(to);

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

  /**
   * Normaliza el teléfono a formato internacional (solo dígitos).
   * Si el número tiene 10 dígitos (Colombia) le antepone el código de país
   * por defecto (WHATSAPP_DEFAULT_COUNTRY_CODE, 57). Así el vendedor no
   * tiene que escribir el +57 a mano.
   */
  private normalizePhone(to: string): string {
    const digits = String(to || '').replace(/\D/g, '');
    if (!digits) return '';
    const countryCode = String(this.config.get('WHATSAPP_DEFAULT_COUNTRY_CODE', '57')).replace(
      /\D/g,
      '',
    );
    if (countryCode && digits.startsWith(countryCode)) return digits;
    if (countryCode && digits.length === 10) return `${countryCode}${digits}`;
    return digits;
  }

  /** Tipo de mensaje de WhatsApp según el MIME del adjunto */
  mediaKind(contentType: string): 'image' | 'audio' | 'document' {
    const type = String(contentType || '').toLowerCase();
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('audio/')) return 'audio';
    return 'document';
  }

  /** Sube un adjunto (imagen/audio/PDF) a WhatsApp y devuelve su media id */
  async uploadMedia(file: {
    filename: string;
    content: string;
    contentType: string;
  }): Promise<string> {
    if (!this.configured) {
      throw new Error(
        'WhatsApp no configurado: defina WHATSAPP_PHONE_NUMBER_ID y WHATSAPP_ACCESS_TOKEN en .env',
      );
    }

    const baseUrl = this.config.get('WHATSAPP_API_URL', 'https://graph.facebook.com/v18.0');
    const phoneId = this.config.get('WHATSAPP_PHONE_NUMBER_ID');
    const contentType = file.contentType || 'application/octet-stream';
    const buffer = Buffer.from(String(file.content || ''), 'base64');

    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', contentType);
    form.append(
      'file',
      new Blob([new Uint8Array(buffer)], { type: contentType }),
      file.filename || 'archivo',
    );

    const res = await fetch(`${baseUrl}/${phoneId}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.config.get('WHATSAPP_ACCESS_TOKEN')}` },
      body: form,
    });

    const body: any = await res.json().catch(() => null);
    if (!res.ok || !body?.id) {
      const detail = body ? JSON.stringify(body) : `HTTP ${res.status}`;
      throw new Error(`WhatsApp media ${res.status}: ${detail}`);
    }
    return body.id;
  }

  /** Envía un adjunto previamente subido (image | audio | document) */
  async sendMedia(
    to: string,
    mediaId: string,
    kind: 'image' | 'audio' | 'document',
    caption?: string,
  ): Promise<any> {
    if (!this.configured) {
      throw new Error(
        'WhatsApp no configurado: defina WHATSAPP_PHONE_NUMBER_ID y WHATSAPP_ACCESS_TOKEN en .env',
      );
    }

    const baseUrl = this.config.get('WHATSAPP_API_URL', 'https://graph.facebook.com/v18.0');
    const phoneId = this.config.get('WHATSAPP_PHONE_NUMBER_ID');
    const phone = this.normalizePhone(to);
    if (phone.length < 7) {
      throw new Error(`Número de WhatsApp inválido: "${to}"`);
    }

    const media: Record<string, any> = { id: mediaId };
    if (caption) media.caption = caption;

    const res = await requestJson(`${baseUrl}/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.get('WHATSAPP_ACCESS_TOKEN')}`,
      },
      body: {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: phone,
        type: kind,
        [kind]: media,
      },
    });

    if (res.status >= 400) {
      const detail = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
      throw new Error(`WhatsApp API ${res.status}: ${detail}`);
    }
    return res.body;
  }
}
