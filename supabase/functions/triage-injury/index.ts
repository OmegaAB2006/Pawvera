import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

serve(async (req) => {
  try {
    const { imageBase64OrUrl, mimeType = 'image/jpeg', notes = '' } = await req.json();
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ level: 'non_critical' }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const isUrl = String(imageBase64OrUrl).startsWith('http');
    const imagePart = isUrl
      ? { fileData: { fileUri: imageBase64OrUrl, mimeType } }
      : { inlineData: { data: imageBase64OrUrl, mimeType } };

    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    'Assess visible animal injury urgency from this photo and notes. ' +
                    'Respond with ONLY one token: critical, non_critical, or can_wait. ' +
                    `Notes: ${notes}`,
                },
                imagePart,
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 16 },
        }),
      }
    );

    const data = await res.json();
    const raw =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim().toLowerCase() ?? '';
    const level =
      raw.includes('critical') && !raw.includes('non_critical')
        ? 'critical'
        : raw.includes('can_wait') || raw.includes('wait')
          ? 'can_wait'
          : 'non_critical';

    return new Response(JSON.stringify({ level }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ level: 'non_critical' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
