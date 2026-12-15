import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/core/auth/rbac';
import {
  runAiContentAssistant,
  runAiExperienceAssistant,
  runAiStayAssistant,
} from '@/core/ai/assistants';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ['SUPPLIER', 'ADMIN', 'STAFF']);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const assistant = body?.assistant;

    if (assistant === 'EXPERIENCE') {
      const output = await runAiExperienceAssistant({
        title: body.title,
        category: body.category,
        destination: body.destination,
        rawNotes: String(body.rawNotes || ''),
        targetLocale: body.targetLocale,
        actorId: auth.userId,
      });
      return NextResponse.json(output);
    }

    if (assistant === 'STAY') {
      const output = await runAiStayAssistant({
        purpose: body.purpose || 'SHORT_TERM_STAY',
        propertyType: body.propertyType,
        destination: body.destination,
        rawNotes: String(body.rawNotes || ''),
        targetLocale: body.targetLocale,
        actorId: auth.userId,
      });
      return NextResponse.json(output);
    }

    if (assistant === 'CONTENT') {
      if (!auth.roles.includes('ADMIN') && !auth.roles.includes('STAFF')) {
        return NextResponse.json({ error: 'Admin role required for global content AI' }, { status: 403 });
      }
      const output = await runAiContentAssistant({
        section: String(body.section || 'general'),
        currentCopy: String(body.currentCopy || ''),
        instruction: String(body.instruction || 'Improve clarity'),
        targetLocale: body.targetLocale,
        actorId: auth.userId,
      });
      return NextResponse.json(output);
    }

    return NextResponse.json(
      { error: 'assistant must be EXPERIENCE, STAY, or CONTENT' },
      { status: 400 },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI assist failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
