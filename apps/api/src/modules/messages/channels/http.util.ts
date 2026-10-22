import * as https from 'https';
import * as http from 'http';
import { URL } from 'url';

export interface JsonResponse {
  status: number;
  body: any;
}

export function requestJson(
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
    timeoutMs?: number;
  } = {},
): Promise<JsonResponse> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const payload = options.body !== undefined ? JSON.stringify(options.body) : undefined;
    const lib = parsed.protocol === 'https:' ? https : http;

    const req = lib.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: `${parsed.pathname}${parsed.search}`,
        method: options.method || 'GET',
        headers: {
          Accept: 'application/json',
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
          ...(options.headers || {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let body: any = text;
          try {
            body = text ? JSON.parse(text) : null;
          } catch {
            body = text;
          }
          resolve({ status: res.statusCode || 0, body });
        });
      },
    );

    req.setTimeout(options.timeoutMs ?? 20000, () =>
      req.destroy(new Error('Timeout al contactar el proveedor')),
    );
    req.on('error', reject);

    if (payload) req.write(payload);
    req.end();
  });
}
