const keys = ["search", "category", "tag", "collection"] as const;
type CabinetFilters = Record<(typeof keys)[number], string>;

export function readCabinetFilters(params: URLSearchParams): CabinetFilters {
  function readSlug(key: "category" | "tag" | "collection") {
    const value = params.get(key) ?? "";
    return /^[a-z0-9-]{1,80}$/.test(value) ? value : "";
  }

  return {
    search: (params.get("search") ?? "")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .trim()
      .slice(0, 120),
    category: readSlug("category"),
    tag: readSlug("tag"),
    collection: readSlug("collection"),
  };
}

export function cabinetQuery(filters: Partial<CabinetFilters>): string {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
