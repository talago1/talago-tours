import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/utils/adminAuth';
import { executeAiPrompt } from '@/lib/ai-router';

export const dynamic = 'force-dynamic';

const TARGET_LOCALES = ['de', 'ru', 'it', 'fr', 'pl', 'es', 'uk'] as const;

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body.action === 'translate') {
      const source = body.source || {};
      if (!source.title && !source.description) {
        return NextResponse.json({ error: 'English title or description is required before translating' }, { status: 400 });
      }

      const systemPrompt = `You are a professional hospitality translator for TALAGO.
Translate the provided English property listing into these exact 7 language codes: ${TARGET_LOCALES.join(', ')}.
Return ONLY valid JSON where each top-level key is a language code (${TARGET_LOCALES.join(', ')}) containing:
{ "title": string, "summary": string, "description": string, "seoTitle": string, "seoDescription": string }.
Keep brand name "TALAGO" untranslated. Preserve formatting and tone.`;

      const prompt = JSON.stringify({
        title: source.title || '',
        summary: source.summary || '',
        description: source.description || '',
        seoTitle: source.seoTitle || '',
        seoDescription: source.seoDescription || '',
      });

      const res = await executeAiPrompt({
        systemPrompt,
        prompt,
        jsonMode: true,
        temperature: 0.25,
      });

      return NextResponse.json({
        translations: JSON.parse(res.text),
        providerUsed: res.providerUsed,
        modelUsed: res.modelUsed,
      });
    }

    const systemPrompt = `You are the TALAGO AI Stay & Property assistant.
Return ONLY valid JSON with keys: title, summary, description, amenities (string[]), houseRules (string[]), seoTitle, seoDescription.
Never invent street addresses or unverified facts.`;

    const prompt = `Purpose: ${body.purpose || 'SHORT_TERM_STAY'}
Property Type: ${body.propertyType || 'VILLA'}
Destination: ${body.destination || 'Unspecified'}
Notes:
${String(body.rawNotes || '')}`;

    const res = await executeAiPrompt({
      systemPrompt,
      prompt,
      jsonMode: true,
      temperature: 0.4,
    });

    return NextResponse.json({
      draft: JSON.parse(res.text),
      providerUsed: res.providerUsed,
      modelUsed: res.modelUsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI Stay assist failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
