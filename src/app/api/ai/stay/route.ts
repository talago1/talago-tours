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

    const systemPrompt = `You are the TALAGO AI Stay & Property Curator (competing with Airbnb and Booking.com).
Rewrite or generate a COMPLETE, high-converting stay/property listing filling EVERY field including optional fields.
Return ONLY valid JSON with keys:
- title (string)
- summary (string, 1-2 punchy sentences)
- description (string, rich multi-paragraph Airbnb/Booking.com quality)
- seoTitle (string, 50-60 chars)
- seoDescription (string, 140-160 chars)
- bedrooms (number)
- bathrooms (number)
- beds (number)
- maxGuests (number)
- areaSqm (number)
- checkInTime (string, e.g. "15:00")
- checkOutTime (string, e.g. "11:00")
- minNights (number)
- instantConfirm (boolean)
- amenities (string[])
- safetyFeatures (string[])
- houseRules (string[])
- cancellationPolicyText (string)
- units (array of 1-3 room/unit options: { name, roomCategory, roomSizeSqm, bedConfigText, quantity, maxAdults, maxChildren, mealPlan: "ROOM_ONLY"|"BREAKFAST"|"HALF_BOARD"|"ALL_INCLUSIVE", amenities: string[] })
Never invent street addresses or unverified coordinates.`;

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
