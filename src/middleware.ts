import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
    const authToken = request.cookies.get('auth_token')
    const { pathname } = request.nextUrl

    // Define paths that do NOT require authentication
    // 1. The root "/" (handled by ClientLayout -> Login)
    // 2. Static assets / public files
    // 3. API routes that might be public (optional, assuming none explicitly requested)
    const isPublicPath =
        pathname === "/" ||
        pathname.startsWith("/_next") ||
        pathname.startsWith("/static") ||
        pathname.match(/\.(png|jpg|jpeg|gif|ico|svg)$/);

    // If user is NOT authenticated and trying to access a protected route
    if (!authToken && !isPublicPath) {
        // Redirect to root logic (Login)
        const url = request.nextUrl.clone()
        url.pathname = '/'
        return NextResponse.redirect(url)
    }

    return NextResponse.next()
}

export const config = {
    // Match everything except:
    // - api routes (if you want them unprotected, but usually we want them protected too)
    // - _next/static (static files)
    // - _next/image (image optimization files)
    // - favicon.ico (favicon file)
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
