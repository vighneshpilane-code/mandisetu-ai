import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/security/session';

const PROTECTED_PAGE_PREFIXES = ['/dashboard'];
const PROTECTED_API_PREFIXES = [
  '/api/pools',
  '/api/orders',
  '/api/buyers/inquire',
  '/api/ai',
  '/api/listings',
  '/api/admin',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestId = request.headers.get('x-request-id') || crypto.randomUUID();

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isProtectedApi = PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (isProtectedPage || isProtectedApi) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;

    if (!session) {
      if (isProtectedApi) {
        return NextResponse.json(
          {
            error: {
              code: 'UNAUTHORIZED',
              message: 'Please sign in with your Google account to access this resource.',
              requestId,
            },
          },
          { status: 401 },
        );
      }

      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const response = NextResponse.next();
  response.headers.set('x-request-id', requestId);
  return response;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/pools/:path*',
    '/api/orders/:path*',
    '/api/buyers/inquire',
    '/api/ai/:path*',
    '/api/listings/:path*',
    '/api/admin/:path*',
  ],
};
