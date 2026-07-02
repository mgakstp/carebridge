export { default } from 'next-auth/middleware';

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/checkin/:path*',
    '/trends/:path*',
    '/packet/:path*',
    '/exercise/:path*',
    '/settings/:path*',
    '/mypage/:path*',
    '/records/:path*',
    '/caregiver/:path*',
    '/community/:path*',
    '/onboarding',
  ],
};
