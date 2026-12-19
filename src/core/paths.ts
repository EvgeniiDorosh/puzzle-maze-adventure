/**
 * Returns a URL for a file in /public, respecting the configured base path.
 * Use this for every asset load so the build works under a GitHub Pages subpath.
 *
 * @example assetPath('assets/atlas.png') -> '/assets/atlas.png' locally,
 *          '/repo-name/assets/atlas.png' on GitHub Pages.
 */
export function assetPath(relativePath: string): string {
  const base = import.meta.env.BASE_URL;
  return base + relativePath.replace(/^\/+/, '');
}
