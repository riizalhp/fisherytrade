import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';

const handleI18nRouting = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === '/en' || pathname === '/id') {
    return NextResponse.redirect(new URL(`${pathname}/perusahaan${search}`, request.url));
  }

  const response = handleI18nRouting(request);
  if (pathname === '/') {
    const location = response.headers.get('location');
    if (location) {
      const target = new URL(location, request.url);
      if (target.pathname === '/en' || target.pathname === '/id') {
        target.pathname = `${target.pathname}/perusahaan`;
        response.headers.set('location', target.toString());
      }
    }
  }

  return response;
}

export const config = {
  // Match only internationalized pathnames, skipping internal Next.js files and static assets
  matcher: ['/', '/(id|en)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)'],
};
