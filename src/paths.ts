const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Map a site-root link to the current deployment's mount point. */
export function sitePath(path: string) {
  return base + path;
}

export async function api<T>(path: string): Promise<T> {
  const resource = import.meta.env.MODE === "pages" ? path + ".json" : path;
  const response = await fetch(sitePath(resource));
  if (!response.ok) throw Error("请求失败");
  return response.json();
}

export function pageRoute(pathname: string) {
  if (pathname === base) return "/";
  if (!pathname.startsWith(base + "/")) return null;
  return pathname.slice(base.length).replace(/\/$/, "") || "/";
}
