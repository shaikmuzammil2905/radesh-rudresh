import { NextResponse } from 'next/server';
import { uploadBufferToS3, listS3Objects, getObjectFromS3 } from '@/lib/s3';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const keyParam = searchParams.get('key');
    const urlParam = searchParams.get('url');

    let targetKey = keyParam || '';
    if (!targetKey && urlParam) {
      const match = urlParam.match(/amazonaws\.com\/(.+)$/);
      if (match && match[1]) {
        targetKey = decodeURIComponent(match[1]);
      }
    }

    if (targetKey) {
      const obj = await getObjectFromS3(targetKey);
      if (!obj) {
        return NextResponse.json({ success: false, message: 'Screenshot not found in storage' }, { status: 404 });
      }
      return new NextResponse(new Uint8Array(obj.buffer), {
        status: 200,
        headers: {
          'Content-Type': obj.contentType,
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    const files = await listS3Objects('media/');
    return NextResponse.json({ success: true, files });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message, files: [] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'media';

    if (!file) {
      return NextResponse.json({ success: false, message: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { url: s3Url, key } = await uploadBufferToS3(buffer, file.name, file.type || 'image/jpeg', folder);
    // Serve via authenticated backend proxy so private S3 bucket policies never return AccessDenied
    const proxyUrl = `/api/upload?key=${encodeURIComponent(key)}`;

    return NextResponse.json({
      success: true,
      url: proxyUrl,
      s3Url,
      key,
      fileName: file.name,
      fileSize: file.size,
      contentType: file.type,
    });
  } catch (err: any) {
    console.error('Upload API Error:', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to upload to AWS S3' },
      { status: 500 }
    );
  }
}
