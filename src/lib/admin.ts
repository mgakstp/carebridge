import type { Session } from 'next-auth';

const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

/**
 * Admin powers (exercise CRUD, pinned notices) are tied to the session, not just
 * the email: the guest demo login resolves to the same user row as the admin's
 * Google account, so a guest session must never count as admin.
 */
export function isAdminSession(session: Session | null | undefined): boolean {
  if (!session?.user?.email) return false;
  if (session.user.isGuest) return false;
  return ADMIN_EMAILS.includes(session.user.email.toLowerCase());
}
