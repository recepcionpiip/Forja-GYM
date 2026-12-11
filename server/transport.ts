/** Keep redirects blocked without requiring Workers' fetch_redirect_error compatibility flag. */
export function pushRequestOptions(payload: RequestInit): RequestInit {
  return { ...payload, redirect: 'manual', signal: AbortSignal.timeout(8000) };
}
