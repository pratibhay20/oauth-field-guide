import "server-only";
import * as icons from "simple-icons";

export interface LogoData {
  path: string | null;
  hex: string | null;
  title: string;
}

type SimpleIcon = { title: string; slug: string; hex: string; path: string };

const bySlug = new Map<string, SimpleIcon>();
for (const value of Object.values(icons as Record<string, unknown>)) {
  const icon = value as SimpleIcon;
  if (icon && typeof icon === "object" && "slug" in icon && "path" in icon) bySlug.set(icon.slug, icon);
}

/** Resolve a simple-icons slug on the server so the large icon set never ships to the client. */
export function getLogo(slug: string | null, title: string, fallbackColor?: string): LogoData {
  const icon = slug ? bySlug.get(slug) : undefined;
  if (!icon) return { path: null, hex: fallbackColor ? fallbackColor.replace("#", "") : null, title };
  return { path: icon.path, hex: icon.hex, title: icon.title };
}
