// Supabase Edge Function: Cloudflare R2 Signed Upload & Download Authorization
// Deploy with: supabase functions deploy r2-presign

export interface PresignRequest {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'video' | 'audio' | 'voice_note' | 'document';
}

export async function handlePresignRequest(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const body = (await req.json()) as PresignRequest;
  const maxBytes = 25 * 1024 * 1024;
  if (!body.sizeBytes || body.sizeBytes > maxBytes) {
    return new Response(JSON.stringify({ error: 'File exceeds 25 MB upload limit' }), { status: 400 });
  }

  const objectKey = `media/${crypto.randomUUID()}/${body.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  return new Response(
    JSON.stringify({
      objectKey,
      expiresInSeconds: 300,
      note: 'Sign PUT request using S3v4 with R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in server env.',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}
