/**
 * Address of a file from the `public/` folder. On GitHub Pages the game lives under
 * /fantasy-chess/, not at the root of the site, so every file path needs that prefix.
 */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '')
