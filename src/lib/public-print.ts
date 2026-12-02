interface PublicPrint {
  id: string;
  render_url: string | null;
  back_render_url: string | null;
  material_key: string;
}

const FINISH_RANK: Record<string, number> = { diamond: 4, gold: 3, silver: 2, plain: 1 };

export function publicPrintIndex(variants: readonly PublicPrint[], requested?: string | null): number {
  const match = requested ? variants.findIndex((variant) => variant.id === requested && variant.render_url) : -1;
  if (match >= 0) return match;

  let best = 0;
  let bestScore = -1;
  variants.forEach((variant, index) => {
    if (!variant.render_url) return;
    const score = (FINISH_RANK[variant.material_key] ?? 1) * 2 + (variant.back_render_url ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

export function publicPrintHref(path: string, id: string): string {
  return `${path}?${new URLSearchParams({ print: id })}`;
}
