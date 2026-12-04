import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function matchesSignature(buffer: Buffer, mimeType: string): boolean {
  switch (mimeType) {
    case 'image/jpeg':
      return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return buffer.length > 8 && buffer.subarray(0, 8).equals(PNG_SIGNATURE);
    case 'image/webp':
      return (
        buffer.length > 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif':
      return (
        buffer.length > 12 &&
        buffer.subarray(4, 8).toString('ascii') === 'ftyp' &&
        (buffer.subarray(8, 12).toString('ascii') === 'avif' ||
          buffer.subarray(8, 12).toString('ascii') === 'avis')
      );
    default:
      return false;
  }
}

function canonicalExtension(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'avif';
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) {
      return NextResponse.json({ error: 'Supplier profile required' }, { status: 403 });
    }

    const formData = await request.formData();
    const files = formData.getAll('files').filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ error: 'No image files provided' }, { status: 400 });
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Storage service not configured' }, { status: 500 });
    }

    const { supabaseAdmin } = await import('@/lib/supabase/server');
    const bucketName = 'talago-tour-media';
    const uploadedUrls: string[] = [];

    for (const file of files.slice(0, 10)) {
      if (!ALLOWED_MIME_TYPES.has(file.type) || file.size > MAX_FILE_SIZE_BYTES) {
        continue;
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      if (!matchesSignature(buffer, file.type)) {
        continue;
      }

      const ext = canonicalExtension(file.type);
      const storagePath = `suppliers/${profile.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { data, error } = await supabaseAdmin.storage
        .from(bucketName)
        .upload(storagePath, buffer, { contentType: file.type, upsert: true });

      if (!error && data) {
        uploadedUrls.push(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucketName}/${storagePath}`
        );
      }
    }

    if (uploadedUrls.length === 0) {
      return NextResponse.json({ error: 'No valid images uploaded (JPEG/PNG/WebP/AVIF up to 8MB).' }, { status: 400 });
    }

    return NextResponse.json({ urls: uploadedUrls });
  } catch (err) {
    console.error('[POST /api/supplier/upload] Error:', err);
    return NextResponse.json({ error: 'Image upload failed' }, { status: 500 });
  }
}
