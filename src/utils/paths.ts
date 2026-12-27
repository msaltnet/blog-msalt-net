const base = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

/** Built tag files keep "#" and "?" percent-encoded in their names, so links must escape that "%" once more. */
export function tagPath(tag: string): string {
  return `/tag/${encodeURIComponent(tag).replace(/%(23|3F)/g, '%25$1')}`;
}

export function withBase(path: string): string {
  return `${base}${path.replace(/^\/+/, '')}`;
}
