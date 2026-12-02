import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import * as QRCode from 'qrcode';

// Baileys es ESM-only: se carga en tiempo de ejecución para no romper el build CJS de Nest.
const dynamicImport = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<any>;

let baileysPromise: Promise<any> | null = null;
const loadBaileys = (): Promise<any> => {
  if (!baileysPromise) {
    baileysPromise = dynamicImport('@whiskeysockets/baileys').catch((err) => {
      baileysPromise = null;
      throw err;
    });
  }
  return baileysPromise;
};

export type BaileysStatus = 'inicializando' | 'qr' | 'conectado' | 'cerrado';

export interface BaileysSessionInfo {
  userId: string;
  status: BaileysStatus;
  qr?: string;
  phone?: string;
  updatedAt: string;
}

/**
 * Sesiones de WhatsApp por vendedor (Baileys).
 * Cada vendedor escanea un QR una sola vez; la sesión queda guardada en disco
 * (WHATSAPP_SESSION_DIR) y se reutiliza en los siguientes envíos.
 */
@Injectable()
export class BaileysService implements OnModuleDestroy {
  private readonly logger = new Logger(BaileysService.name);
  private readonly baseDir: string;
  private readonly sockets = new Map<string, any>();
  private readonly info = new Map<string, BaileysSessionInfo>();
  private readonly sendTimes = new Map<string, number[]>();

  constructor(private config: ConfigService) {
    this.baseDir = this.config.get('WHATSAPP_SESSION_DIR') || path.join(process.cwd(), 'sessions');
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  async onModuleDestroy(): Promise<void> {
    for (const entry of this.sockets.values()) {
      try {
        entry.sock?.end?.(undefined);
      } catch {
        /* noop */
      }
    }
    this.sockets.clear();
  }

  getInfo(userId: string): BaileysSessionInfo | undefined {
    return this.info.get(userId);
  }

  isConnected(userId: string): boolean {
    const info = this.info.get(userId);
    const socket = this.sockets.get(userId);
    return info?.status === 'conectado' && Boolean(socket?.sock?.user);
  }

  /** Normaliza el teléfono a internacional (10 dígitos -> prefijo 57) */
  private normalizePhone(to: string): string {
    const digits = String(to || '').replace(/\D/g, '');
    if (!digits) return '';
    const countryCode = String(this.config.get('WHATSAPP_DEFAULT_COUNTRY_CODE', '57')).replace(/\D/g, '');
    if (countryCode && digits.startsWith(countryCode)) return digits;
    if (countryCode && digits.length === 10) return `${countryCode}${digits}`;
    return digits;
  }

  private toJid(to: string): string {
    return `${this.normalizePhone(to)}@s.whatsapp.net`;
  }

  /**
   * Límite de seguridad por vendedor para reducir riesgo de bloqueo.
   * Por defecto 3 mensajes por minuto (WHATSAPP_MAX_PER_MINUTE).
   */
  private assertRateLimit(userId: string): void {
    const limit = Number(this.config.get('WHATSAPP_MAX_PER_MINUTE', '3')) || 3;
    const windowMs = 60_000;
    const now = Date.now();
    const times = (this.sendTimes.get(userId) || []).filter((t) => now - t < windowMs);

    if (times.length >= limit) {
      const waitSec = Math.max(1, Math.ceil((windowMs - (now - times[0])) / 1000));
      throw new Error(
        `Límite de seguridad de WhatsApp alcanzado (${limit} mensajes por minuto). Espera ${waitSec} segundos y vuelve a intentar.`,
      );
    }

    times.push(now);
    this.sendTimes.set(userId, times);
  }

  /** Conecta (o reutiliza) la sesión del vendedor y devuelve el estado con QR si aplica */
  async connect(userId: string): Promise<BaileysSessionInfo> {
    const current = this.info.get(userId);
    if (current && current.status !== 'cerrado' && this.sockets.has(userId)) {
      return current;
    }

    const baileys = await loadBaileys();
    const makeWASocket = baileys.default ?? baileys.makeWASocket;
    const { useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason } = baileys;

    const dir = path.join(this.baseDir, String(userId));
    const { state, saveCreds } = await useMultiFileAuthState(dir);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false,
      browser: ['Royal CRM', 'Chrome', '1.0.0'],
      markOnlineOnConnect: false,
    });

    this.sockets.set(userId, { sock, saveCreds });
    this.info.set(userId, {
      userId,
      status: 'inicializando',
      updatedAt: new Date().toISOString(),
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update: any) => {
      const entry = this.info.get(userId);
      if (!entry) return;
      const { connection, lastDisconnect, qr } = update || {};

      if (qr) {
        entry.status = 'qr';
        entry.qr = await QRCode.toDataURL(qr);
        entry.updatedAt = new Date().toISOString();
      }

      if (connection === 'open') {
        entry.status = 'conectado';
        entry.qr = undefined;
        entry.phone = sock.user?.id?.split(':')[0]?.split('@')[0];
        entry.updatedAt = new Date().toISOString();
        this.logger.log(`WhatsApp conectado para el usuario ${userId}`);
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        entry.status = 'cerrado';
        entry.updatedAt = new Date().toISOString();
        this.sockets.delete(userId);
        if (!loggedOut) {
          // Reconexión automática ante caídas temporales
          setTimeout(() => {
            this.connect(userId).catch((err) =>
              this.logger.warn(`No se pudo reconectar WhatsApp de ${userId}: ${err?.message}`),
            );
          }, 2000);
        }
      }
    });

    return this.info.get(userId)!;
  }

  /** Cierra la sesión del vendedor (borra credenciales y socket) */
  async disconnect(userId: string): Promise<void> {
    const entry = this.sockets.get(userId);
    this.sockets.delete(userId);
    this.info.delete(userId);
    try {
      entry?.sock?.end?.(undefined);
    } catch {
      /* noop */
    }
    try {
      fs.rmSync(path.join(this.baseDir, String(userId)), { recursive: true, force: true });
    } catch {
      /* noop */
    }
  }

  /** Envía texto desde el WhatsApp del vendedor */
  async sendText(userId: string, to: string, text: string): Promise<any> {
    const socket = this.sockets.get(userId);
    if (!this.isConnected(userId) || !socket) {
      throw new Error(
        'El WhatsApp del vendedor no está conectado. Abre “Conectar mi WhatsApp” y escanea el QR.',
      );
    }
    this.assertRateLimit(userId);
    return socket.sock.sendMessage(this.toJid(to), { text });
  }

  /** Envía imagen/audio/documento desde el WhatsApp del vendedor */
  async sendMedia(
    userId: string,
    to: string,
    media: { filename: string; content: string; contentType: string },
    caption?: string,
  ): Promise<any> {
    const socket = this.sockets.get(userId);
    if (!this.isConnected(userId) || !socket) {
      throw new Error(
        'El WhatsApp del vendedor no está conectado. Abre “Conectar mi WhatsApp” y escanea el QR.',
      );
    }
    this.assertRateLimit(userId);

    const buffer = Buffer.from(String(media.content || ''), 'base64');
    const mimetype = media.contentType || 'application/octet-stream';
    const jid = this.toJid(to);
    const kind = this.mediaKind(mimetype);

    if (kind === 'image') {
      return socket.sock.sendMessage(jid, { image: buffer, caption, mimetype });
    }
    if (kind === 'audio') {
      return socket.sock.sendMessage(jid, { audio: buffer, mimetype, ptt: false });
    }
    return socket.sock.sendMessage(jid, {
      document: buffer,
      mimetype,
      fileName: media.filename || 'archivo',
      caption,
    });
  }

  private mediaKind(contentType: string): 'image' | 'audio' | 'document' {
    const type = String(contentType || '').toLowerCase();
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('audio/')) return 'audio';
    return 'document';
  }
}