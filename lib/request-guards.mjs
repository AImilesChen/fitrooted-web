export class RequestError extends Error {
  constructor(code, status, message) { super(message); this.code=code; this.status=status; }
}

export function checkWriteOrigin(request) {
  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  const expected = new URL(request.url).origin;
  // Next.js normalizes the local server hostname to localhost.
  const local = new URL(request.url);
  const allowed = new Set([expected]);
  if (['localhost','127.0.0.1'].includes(local.hostname)) {
    allowed.add(`${local.protocol}//localhost:${local.port}`);
    allowed.add(`${local.protocol}//127.0.0.1:${local.port}`);
  }
  if (site === 'cross-site' || !origin || !allowed.has(origin)) {
    throw new RequestError('ORIGIN_REJECTED',403,'Please submit from this website.');
  }
}

export async function readBoundedJson(request, limit=16384) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) {
    throw new RequestError('UNSUPPORTED_MEDIA_TYPE',415,'Send JSON content.');
  }
  const announced=Number(request.headers.get('content-length'));
  if (announced > limit) throw new RequestError('PAYLOAD_TOO_LARGE',413,'This request is too large.');
  if (!request.body) throw new RequestError('INVALID_JSON',400,'Send a JSON object.');
  const reader=request.body.getReader();
  const chunks=[]; let length=0;
  try {
    while (true) {
      const {done,value}=await reader.read(); if(done)break;
      length+=value.byteLength;
      if(length>limit){await reader.cancel();throw new RequestError('PAYLOAD_TOO_LARGE',413,'This request is too large.');}
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes=new Uint8Array(length); let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  try {
    const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(!data||typeof data!=='object'||Array.isArray(data))throw new Error();
    return data;
  } catch {throw new RequestError('INVALID_JSON',400,'Send a valid JSON object.');}
}
