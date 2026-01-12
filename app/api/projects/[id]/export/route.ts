import { NextRequest, NextResponse } from 'next/server';
import { exportBuilder } from '@/lib/services/export-builder';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const {
      applyCrops = true,
      targetResolution,
      format = 'jpeg',
    } = body;

    // Validate format
    if (format !== 'jpeg' && format !== 'png') {
      return NextResponse.json(
        { error: 'Invalid format. Must be "jpeg" or "png".' },
        { status: 400 }
      );
    }

    // Validate target resolution if provided
    if (targetResolution && !/^\d+x\d+$/.test(targetResolution)) {
      return NextResponse.json(
        { error: 'Invalid resolution format. Use format like "512x512".' },
        { status: 400 }
      );
    }

    // Export the project
    const result = await exportBuilder.exportProject({
      projectId: id,
      applyCrops,
      targetResolution,
      format,
    });

    // Stream the ZIP file back to the client
    return new NextResponse(result.stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${result.filename}"`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to export project' },
      { status: 500 }
    );
  }
}
