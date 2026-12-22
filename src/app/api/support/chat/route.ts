import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { executeAiPrompt } from '@/lib/ai-router';
import { retrievePublishedSiteContext } from '@/lib/siteRag';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim();
  if (!token) {
    return NextResponse.json({ conversation: null, messages: [] });
  }

  const conversation = await prisma.bookingConversation.findUnique({
    where: { visitorToken: token },
    include: {
      messages: { orderBy: { createdAt: 'asc' }, take: 80 },
    },
  });

  if (!conversation) {
    return NextResponse.json({ conversation: null, messages: [] });
  }

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      visitorToken: conversation.visitorToken,
      mode: conversation.mode,
      status: conversation.status,
      lastPagePath: conversation.lastPagePath,
    },
    messages: conversation.messages,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const messageText = String(body?.message || '').trim();
    const action = String(body?.action || 'send');
    const lang = String(body?.language || 'en');
    const pagePath = body?.pagePath ? String(body.pagePath).slice(0, 200) : undefined;
    const visitorName = body?.visitorName ? String(body.visitorName).slice(0, 80) : undefined;
    const visitorEmail = body?.visitorEmail ? String(body.visitorEmail).slice(0, 120) : undefined;
    let visitorToken = body?.visitorToken ? String(body.visitorToken).trim() : '';

    if (!visitorToken) {
      visitorToken = crypto.randomBytes(16).toString('hex');
    }

    let conversation = await prisma.bookingConversation.findUnique({
      where: { visitorToken },
    });

    if (!conversation) {
      conversation = await prisma.bookingConversation.create({
        data: {
          visitorToken,
          visitorName,
          visitorEmail,
          lastPagePath: pagePath,
          status: 'OPEN',
          mode: 'AI',
          contextEntityType: pagePath?.startsWith('/stays/')
            ? 'STAY'
            : pagePath?.startsWith('/experiences/')
              ? 'EXPERIENCE'
              : 'GENERAL',
        },
      });
    } else if (pagePath || visitorName || visitorEmail) {
      conversation = await prisma.bookingConversation.update({
        where: { id: conversation.id },
        data: {
          ...(pagePath ? { lastPagePath: pagePath } : {}),
          ...(visitorName ? { visitorName } : {}),
          ...(visitorEmail ? { visitorEmail } : {}),
        },
      });
    }

    // Explicit human agent handoff
    if (action === 'request_human') {
      await prisma.bookingConversation.update({
        where: { id: conversation.id },
        data: { mode: 'WAITING_AGENT', status: 'OPEN', lastMessageAt: new Date() },
      });
      await prisma.bookingMessage.create({
        data: {
          conversationId: conversation.id,
          sender: 'SYSTEM',
          body:
            lang === 'ar'
              ? 'تم تحويل المحادثة إلى فريق الدعم المباشر. سيرد عليك أحد الموظفين المتصلين قريباً.'
              : 'You have been transferred to our live support team. An online agent will reply shortly.',
        },
      });
      const updated = await prisma.bookingConversation.findUnique({
        where: { id: conversation.id },
        include: { messages: { orderBy: { createdAt: 'asc' }, take: 80 } },
      });
      return NextResponse.json({
        conversation: { id: updated!.id, visitorToken, mode: updated!.mode, status: updated!.status },
        messages: updated!.messages,
      });
    }

    if (!messageText) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Store visitor message
    await prisma.bookingMessage.create({
      data: {
        conversationId: conversation.id,
        sender: 'VISITOR',
        body: messageText,
      },
    });
    await prisma.bookingConversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date(), status: 'OPEN' },
    });

    let sources: Array<{ title: string; url: string; type: string }> = [];

    // Only invoke AI when conversation is in AI mode
    if (conversation.mode === 'AI') {
      const wantsHuman = /\b(human|agent|person|support|representative|staff|talk to someone|موظف|بشري|دعم مباشر|اكلم حد|أكلم حد)\b/i.test(
        messageText
      );

      if (wantsHuman) {
        await prisma.bookingConversation.update({
          where: { id: conversation.id },
          data: { mode: 'WAITING_AGENT' },
        });
        await prisma.bookingMessage.create({
          data: {
            conversationId: conversation.id,
            sender: 'SYSTEM',
            body:
              lang === 'ar'
                ? 'تم تحويلك إلى موظف دعم مباشر. يرجى الانتظار لحظات.'
                : 'Transferring you to a live TALAGO support agent. Please hold on.',
          },
        });
      } else {
        const rag = await retrievePublishedSiteContext(messageText, lang, pagePath);
        sources = rag.sources.map((s) => ({ title: s.title, url: s.url, type: s.type }));

        try {
          const systemPrompt = `You are TALAGO's internal AI support assistant.
STRICT RULES:
1. Answer ONLY using the PUBLISHED SITE CONTENT provided below. Do NOT invent prices, policies, addresses, or tours.
2. Reply in the SAME language as the user's message (if Arabic, reply in natural Arabic).
3. If the answer is NOT in the provided content, or involves changing/cancelling a specific booking, payment dispute, or complaint, set "needsHuman": true.
4. Keep replies concise, friendly, and helpful. Include relevant relative links (e.g. /experiences/..., /stays/..., /faq) when helpful.
5. Return ONLY valid JSON: { "reply": string, "needsHuman": boolean }.`;

          const res = await executeAiPrompt({
            systemPrompt,
            prompt: `Current page: ${pagePath || '/'}\n\nPUBLISHED SITE CONTENT:\n${rag.contextText}\n\nUSER MESSAGE:\n${messageText}`,
            jsonMode: true,
            temperature: 0.2,
          });

          const parsed = JSON.parse(res.text) as { reply?: string; needsHuman?: boolean };
          const replyText =
            String(parsed.reply || '').trim() ||
            (lang === 'ar'
              ? 'سأقوم بتحويل سؤالك إلى أحد موظفي الدعم المتصلين.'
              : 'Let me connect you with one of our online support agents.');

          await prisma.bookingMessage.create({
            data: {
              conversationId: conversation.id,
              sender: 'AI',
              body: replyText,
            },
          });

          if (parsed.needsHuman) {
            await prisma.bookingConversation.update({
              where: { id: conversation.id },
              data: { mode: 'WAITING_AGENT' },
            });
          }
        } catch {
          await prisma.bookingConversation.update({
            where: { id: conversation.id },
            data: { mode: 'WAITING_AGENT' },
          });
          await prisma.bookingMessage.create({
            data: {
              conversationId: conversation.id,
              sender: 'SYSTEM',
              body:
                lang === 'ar'
                  ? 'المساعد الذكي غير متاح حالياً، تم تحويل رسالتك مباشرة إلى فريق الدعم البشري.'
                  : 'Our AI assistant is temporarily unavailable. Your message has been forwarded to a live support agent.',
            },
          });
        }
      }
    }

    const updated = await prisma.bookingConversation.findUnique({
      where: { id: conversation.id },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 80 } },
    });

    return NextResponse.json({
      conversation: {
        id: updated!.id,
        visitorToken,
        mode: updated!.mode,
        status: updated!.status,
      },
      messages: updated!.messages,
      sources,
    });
  } catch (err: unknown) {
    console.error('[support/chat] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Chat error' },
      { status: 500 }
    );
  }
}
