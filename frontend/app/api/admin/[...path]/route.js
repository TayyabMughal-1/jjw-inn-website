import { NextResponse } from 'next/server';

// The admin panel talks to Laravel through this route. The sign-in token stays in an
// HttpOnly cookie, so scripts running on a page can never read it.
export const dynamic = 'force-dynamic';

const COOKIE = 'jjw_admin';
const COOKIE_DAYS = 30;
// Marks a browser that signed in before, so wrong passwords typed elsewhere cannot lock its owner out.
const DEVICE_COOKIE = 'jjw_admin_device';
const DEVICE_DAYS = 365;
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api/admin' };

const reply = (body, status) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function handle(request, { params }) {
  const { path } = await params;
  if (path.some(part => part === '.' || part === '..' || /[\\/]/.test(part))) return reply({ message: 'Not found.' }, 404);
  // Other websites cannot send this header without permission, which stops cross-site requests.
  if (request.method !== 'GET' && request.headers.get('x-jjw-admin') !== '1') return reply({ message: 'Request blocked.' }, 403);

  const target = `${API_BASE}/api/v1/admin/${path.map(encodeURIComponent).join('/')}${new URL(request.url).search}`;
  const headers = { Accept: 'application/json' };
  const token = request.cookies.get(COOKIE)?.value;
  if (token) headers.Authorization = `Bearer ${token}`;
  const signingIn = path.length === 1 && (path[0] === 'login' || path[0] === 'setup');
  const device = request.cookies.get(DEVICE_COOKIE)?.value;
  if (signingIn && device) headers['X-JJW-Device'] = device;
  const contentType = request.headers.get('content-type');
  if (contentType) headers['Content-Type'] = contentType;

  let response;
  let result;
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual'
    });
    result = await response.json().catch(() => ({}));
  } catch {
    return reply({ message: 'The blog API is not running or could not be reached.' }, 502);
  }

  if (signingIn && response.ok && result.data?.token) {
    const next = reply({ data: { user: result.data.user } }, response.status);
    next.cookies.set(COOKIE, result.data.token, { ...cookieOptions, maxAge: COOKIE_DAYS * 24 * 60 * 60 });
    if (result.data.device) next.cookies.set(DEVICE_COOKIE, result.data.device, { ...cookieOptions, maxAge: DEVICE_DAYS * 24 * 60 * 60 });
    return next;
  }

  const next = reply(result, response.status);
  const signedOut = path.length === 1 && path[0] === 'logout';
  if (signedOut || (response.status === 401 && !signingIn)) next.cookies.set(COOKIE, '', { ...cookieOptions, maxAge: 0 });
  return next;
}

export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
