import { NextResponse } from 'next/server';
import { widgetData } from '../../../lib/cloudbeds-widget';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const noStore = { 'Cache-Control': 'no-store' };
  try {
    const { status, body } = await widgetData({
      action: params.get('action'),
      start: params.get('startDate'),
      end: params.get('endDate'),
      roomTypeId: params.get('roomTypeId') || ''
    });
    return NextResponse.json(body, { status, headers: noStore });
  } catch (error) {
    console.error('[booking widget]', error);
    return NextResponse.json({ error: 'Rates are unavailable right now' }, { status: 502, headers: noStore });
  }
}
