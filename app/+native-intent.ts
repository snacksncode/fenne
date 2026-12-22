/** Something shared with Fenne opens the app at a link that has no screen yet. */
export const redirectSystemPath = ({ path }: { path: string }) => (path.includes('://expo-sharing') ? '/' : path);
