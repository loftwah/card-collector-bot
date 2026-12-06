"use client";

import { useEffect, useRef, useState } from "react";
import { displayFinish, printTitle as editionPrintTitle } from "@/lib/utils";
import CardViewer from "./cards/CardViewer";
import CardInspector from "./player/CardInspector";
import { artworkOriginLabel } from "@/lib/artwork-origin";
import { publicPrintHref, publicPrintIndex } from "@/lib/public-print";

interface Variant {
  id: string;
  name: string;
  edition_id?: string;
  edition_name?: string;
  artwork_origin?: string;
  material_key: string;
  effect_key: string | null;
  render_url: string | null;
  back_render_url: string | null;
}

function printTitleOf(variant?: Variant): string | null {
  return editionPrintTitle(variant?.edition_name);
}

export default function PublicVariantViewer({
  cabinetHref,
  printPath,
  initialPrintId,
  unavailablePrint = false,
  name,
  subtitle,
  description,
  bio,
  quote,
  rarity,
  setName,
  tags,
  variants,
  collection,
  cardBackUrl,
  attributes = [],
  sourceWork,
  sourceRefs = [],
  reviewStatus,
}: {
  cabinetHref: string;
  printPath?: string;
  initialPrintId?: string;
  unavailablePrint?: boolean;
  name: string;
  subtitle: string | null;
  description: string;
  bio?: string | null;
  quote?: string | null;
  rarity: string | null;
  setName: string | null;
  tags: string[];
  variants: Variant[];
  collection?: { name: string; logo_url: string | null; description: string } | null;
  cardBackUrl?: string | null;
  attributes?: Array<{ label?: string; value?: string; unit?: string | null }>;
  sourceWork?: string | null;
  sourceRefs?: string[];
  reviewStatus?: string;
}) {
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(() => publicPrintIndex(variants, initialPrintId));
  const [showUnavailablePrint, setShowUnavailablePrint] = useState(unavailablePrint);
  const [share, setShare] = useState<{ id: string; copied: boolean } | null>(null);
  const [copying, setCopying] = useState(false);
  const copyInFlight = useRef(false);
  useEffect(() => {
    setReady(true);
  }, []);
  const variant = variants[selected] ?? variants[0];
  const selectedFinish = variant
    ? displayFinish(variant.name, variant.material_key, variant.effect_key)
    : null;
  const printTitle = printTitleOf(variant);
  const fallbackBack = cardBackUrl ?? "/brand/card-back.webp";
  const shareHref = printPath && variant?.render_url ? publicPrintHref(printPath, variant.id) : null;

  function selectPrint(index: number) {
    const print = variants[index];
    if (!print) return;
    setSelected(index);
    setShowUnavailablePrint(false);
    const url = new URL(window.location.href);
    url.searchParams.set("print", print.id);
    window.history.replaceState(window.history.state, "", url);
  }

  async function copyPrintLink() {
    if (!shareHref || !variant || copyInFlight.current) return;
    copyInFlight.current = true;
    setCopying(true);
    const id = variant.id;
    const url = new URL(shareHref, window.location.origin);
    try {
      await navigator.clipboard.writeText(url.href);
      setShare({ id, copied: true });
    } catch {
      setShare({ id, copied: false });
    } finally {
      copyInFlight.current = false;
      setCopying(false);
    }
  }
  const editionKey = (item: Variant) => item.edition_id ?? item.edition_name ?? name;
  const editions = new Map(variants.map((item) => [editionKey(item), printTitleOf(item) ?? name]));
  const editionLabels = new Map<string, string>();
  for (const [key, title] of editions) {
    const peers = [...editions].filter(([, label]) => label === title);
    const number = peers.findIndex(([id]) => id === key) + 1;
    editionLabels.set(key, peers.length > 1 ? `${title} · Edition ${number}` : title);
  }
  return (
    <article className="public-print">
      <header className="public-print__heading min-w-0 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-2">
          {rarity ? <span className="badge badge-rare">{rarity}</span> : null}
          {setName ? <span className="badge">{setName}</span> : null}
          {tags.map((tag) => (
            <span key={tag} className="chip">
              {tag}
            </span>
          ))}
        </div>
        <h1 className="display mt-3 text-[clamp(2.5rem,7vw,5.5rem)]">{name}</h1>
        {printTitle ? (
          <p className="mt-2 text-lg text-[var(--brass)]">Print · {printTitle}</p>
        ) : subtitle ? (
          <p className="mt-2 text-lg text-[var(--brass)]">{subtitle}</p>
        ) : null}
      </header>
      <div className="public-print__object min-w-0">
        {showUnavailablePrint ? (
          <p className="mb-3 text-sm text-[var(--muted)]">This print is unavailable. Showing a published print.</p>
        ) : null}
        {variants.length > 1 ? (
          <label className="field mb-3">
            <span id="public-print-selector-label">Print and finish</span>
            <select
              aria-labelledby="public-print-selector-label"
              className="input min-h-11 w-full"
              value={selected}
              disabled={!ready}
              onChange={(event) => selectPrint(Number(event.target.value))}
            >
              {variants.map((item, index) => {
                const finish = displayFinish(item.name, item.material_key, item.effect_key);
                return (
                  <option key={item.id} value={index}>
                    {editionLabels.get(editionKey(item))} · {finish}
                    {item.name !== finish ? ` (${item.name})` : ""}
                  </option>
                );
              })}
            </select>
          </label>
        ) : null}
        <CardInspector
          frontUrl={variant?.render_url ?? null}
          backUrl={variant?.back_render_url ?? null}
          fallbackUrl={fallbackBack}
          name={name}
          finish={selectedFinish ?? ""}
          collection={collection?.name ?? null}
          framed
          viewerItems={
            variant?.render_url
              ? [{
                  id: variant.id,
                  name,
                  variation: printTitle,
                  collection: collection?.name,
                  finish: selectedFinish,
                  provenance: artworkOriginLabel(variant.artwork_origin),
                  front: variant.render_url,
                  back: variant.back_render_url ?? fallbackBack,
                }]
              : []
          }
        />
        {shareHref && variant ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button className="btn btn-secondary btn-sm min-h-11" type="button" disabled={!ready || copying} onClick={copyPrintLink}>
              Copy print link
            </button>
            <span role="status" className="text-sm text-[var(--muted)]">
              {share?.id === variant.id && (share.copied ? "Print link copied" : (
                <a className="text-link" href={shareHref}>Open print link</a>
              ))}
            </span>
          </div>
        ) : null}
        {variant?.render_url ? (
          <noscript>
            <a className="text-link" href={variant.back_render_url ?? fallbackBack}>View the card back</a>
          </noscript>
        ) : null}
        {variant && !variant.back_render_url ? (
          <p className="mt-2 text-sm text-[var(--muted)]">This print uses the Foilbury card back.</p>
        ) : null}
      </div>
      <div className="public-print__notes min-w-0 [overflow-wrap:anywhere]">
        <p className="prose mt-6 text-[var(--muted)]">{bio || description}</p>
        {quote ? (
          <blockquote className="font-display mt-5 border-l-2 border-[var(--brass)] pl-4 text-2xl leading-snug text-balance text-[var(--ink)]">
            “{quote}”
          </blockquote>
        ) : null}

        {attributes.length ? (
          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--line)] pt-5 text-sm">
            {attributes.slice(0, 6).map((attribute) => (
              <div key={`${attribute.label}-${attribute.value}`}>
                <dt className="font-mono text-[0.6875rem] tracking-[0.12em] text-[var(--muted)] uppercase">
                  {attribute.label}
                </dt>
                <dd className="mt-1">
                  {attribute.value}
                  {attribute.unit ? ` ${attribute.unit}` : ""}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="mt-5 grid gap-2 border-t border-[var(--line)] pt-4 text-sm text-[var(--muted)]">
          {variant?.artwork_origin ? <p>{artworkOriginLabel(variant.artwork_origin)}</p> : null}
          {sourceWork ? (
            <p>
              <span className="font-mono text-[0.6875rem] tracking-[0.12em] uppercase">Source</span>{" "}
              · {sourceWork}
            </p>
          ) : null}
          <p>
            <span className="font-mono text-[0.6875rem] tracking-[0.12em] uppercase">Review</span> ·{" "}
            {reviewStatus ?? "unreviewed"}
          </p>
          {sourceRefs.length ? (
            <p className="break-words">
              <span className="font-mono text-[0.6875rem] tracking-[0.12em] uppercase">
                References
              </span>{" "}
              · {sourceRefs.length} retained source {sourceRefs.length === 1 ? "link" : "links"} in
              the editorial record.
            </p>
          ) : null}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <a className="btn btn-primary" href="/login?next=%2Fplay">
            Sign in to collect
          </a>
          <a className="btn btn-secondary" href={cabinetHref}>
            Back to the catalogue
          </a>
        </div>
      </div>
      <CardViewer />
    </article>
  );
}
