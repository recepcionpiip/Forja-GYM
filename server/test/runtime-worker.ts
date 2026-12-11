// Synthetic keys only. Exercise production encryption/options in workerd without contacting a push provider.
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { pushRequestOptions } from '../transport';
const b64 = (data: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(data)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export default {
  async fetch() {
    try {
      const client = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
        'deriveBits',
      ]);
      const vapid = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
        'sign',
        'verify',
      ]);
      if (!('privateKey' in client) || !('privateKey' in vapid))
        throw new Error('Expected EC key pairs');
      const jwk = (await crypto.subtle.exportKey('jwk', vapid.privateKey)) as JsonWebKey;
      const payload = await buildPushPayload(
        { data: { kind: 'test', at: Date.now() } },
        {
          endpoint: 'https://web.push.apple.com/not-sent',
          expirationTime: null,
          keys: {
            p256dh: b64((await crypto.subtle.exportKey('raw', client.publicKey)) as ArrayBuffer),
            auth: b64(crypto.getRandomValues(new Uint8Array(16)).buffer),
          },
        },
        {
          subject: 'https://example.com',
          publicKey: b64((await crypto.subtle.exportKey('raw', vapid.publicKey)) as ArrayBuffer),
          privateKey: jwk.d!,
        },
      );
      const request = new Request(
        'https://web.push.apple.com/not-sent',
        pushRequestOptions(payload),
      );
      return Response.json({
        ok: true,
        bytes: (await request.arrayBuffer()).byteLength,
        redirect: request.redirect,
        encoding: request.headers.get('Content-Encoding'),
        vapid: request.headers.get('Authorization')?.startsWith('vapid t='),
      });
    } catch {
      return Response.json({ ok: false }, { status: 500 });
    }
  },
};
