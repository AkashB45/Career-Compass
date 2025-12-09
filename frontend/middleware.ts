import { clerkMiddleware } from '@clerk/nextjs/server';

export default clerkMiddleware();

export const config = {
  matcher: [
    // Protect ALL routes except static assets & public pages
    '/((?!_next|favicon.ico|public|sign-in|sign-up).*)',
    '/(api|trpc)(.*)',
  ],
};
