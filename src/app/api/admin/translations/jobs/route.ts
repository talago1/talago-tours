import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const jobs = await prisma.translationJob.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 40,
    });

    const summaries = jobs.map((j) => {
      const statusMap = (j.chunkStatus && typeof j.chunkStatus === 'object' ? j.chunkStatus : {}) as Record<
        string,
        Record<string, string>
      >;
      let totalChunks = 0;
      let doneChunks = 0;
      let failedChunks = 0;
      for (const lang of Object.keys(statusMap)) {
        const chunks = statusMap[lang] || {};
        for (const k of Object.keys(chunks)) {
          totalChunks += 1;
          if (chunks[k] === 'DONE') doneChunks += 1;
          else if (chunks[k] === 'FAILED') failedChunks += 1;
        }
      }
      return {
        id: j.id,
        entityType: j.entityType,
        entityId: j.entityId || j.tourId,
        tourId: j.tourId,
        status: j.status,
        targetLangs: j.targetLangs,
        totalChunks,
        doneChunks,
        failedChunks,
        percent: totalChunks > 0 ? Math.round((doneChunks / totalChunks) * 100) : 0,
        updatedAt: j.updatedAt.toISOString(),
        createdAt: j.createdAt.toISOString(),
      };
    });

    return NextResponse.json({ jobs: summaries });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load translation jobs' },
      { status: 500 }
    );
  }
}
