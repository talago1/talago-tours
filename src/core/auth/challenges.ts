import crypto from 'crypto';
import { AuthChallengeChannel, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

if (typeof window !== 'undefined') {
  throw new Error('Security Violation: core/auth/challenges cannot be imported into client bundle.');
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export async function createAuthChallenge(params: {
  userId?: string | null;
  channel: AuthChallengeChannel;
  identifier: string;
  ttlMinutes?: number;
  withOtpCode?: boolean;
  metadata?: Prisma.InputJsonValue;
}) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const rawOtp = params.withOtpCode
    ? String(crypto.randomInt(100000, 999999))
    : null;

  const expiresAt = new Date(Date.now() + (params.ttlMinutes ?? 30) * 60 * 1000);

  // Invalidate prior unconsumed challenges for same channel + identifier
  await prisma.authChallenge.updateMany({
    where: {
      channel: params.channel,
      identifier: params.identifier,
      consumedAt: null,
    },
    data: { consumedAt: new Date() },
  });

  const challenge = await prisma.authChallenge.create({
    data: {
      userId: params.userId ?? null,
      channel: params.channel,
      identifier: params.identifier,
      tokenHash: sha256(rawToken),
      codeHash: rawOtp ? sha256(rawOtp) : null,
      expiresAt,
      metadataJson: params.metadata ?? undefined,
    },
  });

  return {
    challengeId: challenge.id,
    rawToken,
    rawOtp,
    expiresAt,
  };
}

export async function consumeAuthChallengeByToken(params: {
  channel: AuthChallengeChannel;
  rawToken: string;
}) {
  const tokenHash = sha256(params.rawToken);
  const now = new Date();

  const challenge = await prisma.authChallenge.findUnique({
    where: { tokenHash },
  });

  if (
    !challenge ||
    challenge.channel !== params.channel ||
    challenge.consumedAt !== null ||
    challenge.expiresAt <= now
  ) {
    return null;
  }

  await prisma.authChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: now },
  });

  return challenge;
}

export async function verifyAuthChallengeOtp(params: {
  channel: AuthChallengeChannel;
  identifier: string;
  rawOtp: string;
}): Promise<{ ok: true; userId: string | null } | { ok: false; reason: 'NOT_FOUND' | 'EXPIRED' | 'MAX_ATTEMPTS' | 'INVALID_CODE' }> {
  const now = new Date();
  const challenge = await prisma.authChallenge.findFirst({
    where: {
      channel: params.channel,
      identifier: params.identifier,
      consumedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) return { ok: false, reason: 'NOT_FOUND' };
  if (challenge.expiresAt <= now) return { ok: false, reason: 'EXPIRED' };
  if (challenge.attempts >= challenge.maxAttempts) return { ok: false, reason: 'MAX_ATTEMPTS' };

  const codeMatch =
    challenge.codeHash !== null &&
    crypto.timingSafeEqual(
      Buffer.from(challenge.codeHash, 'hex'),
      Buffer.from(sha256(params.rawOtp.trim()), 'hex'),
    );

  if (!codeMatch) {
    await prisma.authChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    return { ok: false, reason: 'INVALID_CODE' };
  }

  await prisma.authChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: now },
  });

  return { ok: true, userId: challenge.userId };
}
