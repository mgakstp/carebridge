import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ error: 'Translation disabled' }, { status: 404 });
}
