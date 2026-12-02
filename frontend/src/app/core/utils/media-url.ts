/** Listing photos are stored as absolute site URLs; every language build serves the same files at `/media`. */
export function mediaPath(url: string): string {
  const at = url.indexOf('/media/');
  return at === -1 ? url : url.slice(at);
}
