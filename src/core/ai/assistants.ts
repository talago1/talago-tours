import { executeAiPrompt } from '@/lib/ai-router';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { recordAuditLog } from '@/core/audit/auditLog';

if (typeof window !== 'undefined') {
  throw new Error('Security Violation: core/ai/assistants cannot be imported into client bundle.');
}

export interface AiExperienceAssistInput {
  title?: string;
  category?: string;
  destination?: string;
  rawNotes: string;
  targetLocale?: string;
  actorId?: string | null;
}

export async function runAiExperienceAssistant(input: AiExperienceAssistInput) {
  if (!(await isFeatureEnabled('ai.experiences'))) {
    throw new Error('AI Experience Creation assistant is disabled');
  }

  const systemPrompt = `You are the TALAGO AI Experience Creation assistant.
Return ONLY valid JSON with keys: title, summary, description, highlights (string[]), inclusions (string[]), exclusions (string[]), missingInfo (string[]), seoTitle, seoDescription.
NEVER invent prices, availability, addresses, or real-world facts not in the input. Draft only; never auto-publish.`;

  const prompt = `Experience context:
Title: ${input.title || '(draft)'}
Category: ${input.category || 'TOURS'}
Destination: ${input.destination || '(unspecified)'}
Target language: ${input.targetLocale || 'en'}
Notes from operator:
${input.rawNotes}`;

  const res = await executeAiPrompt({
    systemPrompt,
    prompt,
    jsonMode: true,
    temperature: 0.4,
  });

  await recordAuditLog({
    actorId: input.actorId ?? null,
    actorType: 'SUPPLIER',
    action: 'AI_EXPERIENCE_ASSIST',
    entityType: 'AI',
    metadata: { provider: res.providerUsed, model: res.modelUsed },
  });

  return {
    draft: JSON.parse(res.text),
    providerUsed: res.providerUsed,
    modelUsed: res.modelUsed,
  };
}

export interface AiStayAssistInput {
  purpose: 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
  propertyType?: string;
  destination?: string;
  rawNotes: string;
  targetLocale?: string;
  actorId?: string | null;
}

export async function runAiStayAssistant(input: AiStayAssistInput) {
  if (!(await isFeatureEnabled('ai.stays'))) {
    throw new Error('AI Stay Creation assistant is disabled');
  }

  const systemPrompt = `You are the TALAGO AI Stay & Property assistant.
Return ONLY valid JSON with keys: title, summary, description, amenities (string[]), houseRules (string[]), missingInfo (string[]), seoTitle, seoDescription.
NEVER invent prices, availability, street addresses, or property specs not in the input. Draft only; never auto-publish.`;

  const prompt = `Property context:
Purpose: ${input.purpose}
Type: ${input.propertyType || 'APARTMENT'}
Destination: ${input.destination || '(unspecified)'}
Target language: ${input.targetLocale || 'en'}
Notes from owner:
${input.rawNotes}`;

  const res = await executeAiPrompt({
    systemPrompt,
    prompt,
    jsonMode: true,
    temperature: 0.4,
  });

  await recordAuditLog({
    actorId: input.actorId ?? null,
    actorType: 'SUPPLIER',
    action: 'AI_STAY_ASSIST',
    entityType: 'AI',
    metadata: { provider: res.providerUsed, model: res.modelUsed },
  });

  return {
    draft: JSON.parse(res.text),
    providerUsed: res.providerUsed,
    modelUsed: res.modelUsed,
  };
}

export async function runAiContentAssistant(input: {
  section: string;
  currentCopy: string;
  instruction: string;
  targetLocale?: string;
  actorId?: string | null;
}) {
  if (!(await isFeatureEnabled('ai.content'))) {
    throw new Error('Global AI Content Management is disabled');
  }

  const systemPrompt = `You are the TALAGO Global Content Editor.
Return ONLY valid JSON with keys: revisedText, seoTitle, seoDescription.
Keep tone calm, minimal, professional, with zero exaggerated promises or fake statistics.`;

  const prompt = `Section: ${input.section}
Target language: ${input.targetLocale || 'en'}
Instruction: ${input.instruction}
Current copy:
${input.currentCopy}`;

  const res = await executeAiPrompt({
    systemPrompt,
    prompt,
    jsonMode: true,
    temperature: 0.3,
  });

  await recordAuditLog({
    actorId: input.actorId ?? null,
    actorType: 'ADMIN',
    action: 'AI_CONTENT_ASSIST',
    entityType: 'AI',
    metadata: { section: input.section, provider: res.providerUsed, model: res.modelUsed },
  });

  return {
    result: JSON.parse(res.text),
    providerUsed: res.providerUsed,
    modelUsed: res.modelUsed,
  };
}
