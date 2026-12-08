import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { sanitizeRecord } from '@/lib/security/sanitize';
import { createPool, listPools } from '@/lib/domain/pools';

const CreatePoolSchema = z.object({
  title: z.string().min(3).max(100),
  fpoName: z.string().min(2).max(80),
  commodity: z.string().min(1).max(60),
  grade: z.string().min(1).max(30).default('FAQ'),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(60),
  targetQuintals: z.number().positive().max(10000),
  baseModalPrice: z.number().positive().max(100000),
  initialQuintals: z.number().positive().max(5000),
  closingDate: z.string().min(8).max(20),
});

export async function GET() {
  return NextResponse.json({ pools: listPools() });
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to create a pool', 401, 'UNAUTHORIZED');
    }

    const raw = CreatePoolSchema.parse(await request.json());
    const clean = sanitizeRecord(raw);

    const pool = createPool({
      ...clean,
      creatorUid: session.user.uid,
      creatorName: session.user.name,
    });

    return NextResponse.json({ pool }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
