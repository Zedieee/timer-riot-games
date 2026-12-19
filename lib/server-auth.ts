/** Prefer the Authorization header. Some existing callers still send a credential in JSON. */
export function isServerAuthorized(
  request: Request,
  secret: string | undefined,
  jsonCredential?: unknown,
): boolean {
  if (!secret?.trim()) return false;

  const authorization = request.headers.get('authorization');
  return authorization === null
    ? jsonCredential === secret
    : authorization === `Bearer ${secret}`;
}
