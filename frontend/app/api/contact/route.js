// Passes the contact form to Laravel, which sends the email (POST /api/v1/contact).
export const dynamic = 'force-dynamic';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const FIELDS = ['first', 'last', 'email', 'arrival', 'departure', 'suite', 'topic', 'message', 'website'];
const FAILED = 'Sorry, your message could not be sent. Please call 704-312-2444 or email stay@jjwinn.com.';
const reply = (message, status) => Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return reply('Request blocked.', 403);
  if (Number(request.headers.get('content-length')) > 50000) return reply('The message is too long.', 413);

  // A browser that submits before the page script is ready sends normal form data.
  const isJson = (request.headers.get('content-type') || '').includes('application/json');
  let input;
  try {
    input = isJson ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return reply('The form could not be read.', 400);
  }
  const body = Object.fromEntries(FIELDS.filter(name => typeof input?.[name] === 'string').map(name => [name, input[name]]));

  try {
    const response = await fetch(`${API_BASE}/api/v1/contact`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(25000)
    });
    if (response.ok) return reply('Thank you. Your message has been sent.', 200);
    if (response.status === 422) return reply((await response.json()).message || 'Please check the form.', 422);
    if (response.status === 429) return reply('Too many messages were sent just now. Please try again in a few minutes, or call 704-312-2444.', 429);
    console.error(`[contact form] the API answered with ${response.status}`);
  } catch (error) {
    console.error('[contact form]', error?.name || 'network error');
  }
  return reply(FAILED, 502);
}
