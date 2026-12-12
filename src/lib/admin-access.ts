/** Roles are authoritative database records, never browser storage or email comparisons. */
export function hasVerifiedAdminAccess(
  user: { email_confirmed_at?: string | null } | null,
  hasAdminRole: boolean,
): boolean {
  return Boolean(user?.email_confirmed_at) && hasAdminRole;
}