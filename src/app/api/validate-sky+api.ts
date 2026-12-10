import { validateSkyImage } from '@/server/sky-model';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.image !== 'string' || !body.image.length || body.image.length > 12000000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.image)) return Response.json({ error: 'This photo cannot be read. Take another photo.' }, { status: 400 });
    const valid = await validateSkyImage(body.image);
    if (!valid) return Response.json({ error: 'The checker isn’t confident this is sky. Cloudy skies are welcome too. Try a brighter photo with more sky and fewer buildings or trees.' }, { status: 422 });
    return Response.json({ valid: true });
  } catch {
    return Response.json({ error: 'The sky checker is temporarily unavailable. Your photo has been kept so you can retry the check.' }, { status: 503 });
  }
}
