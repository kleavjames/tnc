/** Public website address, without a trailing slash. */
export function webBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_WEB_URL ??
    process.env.WEB_ORIGIN ??
    'http://localhost:3000'
  ).replace(/\/$/, '');
}
