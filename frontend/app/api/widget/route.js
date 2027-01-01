import { requestAllowed, widgetData } from '../../../lib/cloudbeds-widget';

export const dynamic = 'force-dynamic';

function headersFor(request) {
  const headers = { 'Cache-Control': 'no-store', 'X-LiteSpeed-Cache-Control': 'no-cache', Vary: 'Origin' };
  const origin = request.headers.get('origin');
  if (origin && requestAllowed(request.headers)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

const notAllowed = headers => Response.json({ success: false, message: 'not allowed' }, { status: 403, headers });

export async function GET(request) {
  const headers = headersFor(request);
  if (!requestAllowed(request.headers)) return notAllowed(headers);
  try {
    const { status, body } = await widgetData(new URL(request.url).searchParams);
    return Response.json(body, { status, headers });
  } catch (error) {
    console.error('[booking widget]', error);
    return Response.json({ success: false, message: 'Cloudbeds request failed' }, { status: 502, headers });
  }
}

export function OPTIONS(request) {
  const headers = headersFor(request);
  if (!requestAllowed(request.headers)) return notAllowed(headers);
  return new Response(null, {
    status: 204,
    headers: { ...headers, 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Accept, Content-Type' }
  });
}
