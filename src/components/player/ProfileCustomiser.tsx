"use client";

import { createPortal } from "react-dom";
import CollectorSheet from "./CollectorSheet";
import AchievementBadgeArt from "./AchievementBadgeArt";
import ShareLinkButton from "./ShareLinkButton";
import { profileSharePresentation } from "../../lib/profile-snapshot";
import { useMemo, useState, useRef, useEffect } from "react";
import { ArrowDown, ArrowUp, Check, Loader2, RotateCcw, Save, X } from "lucide-react";
import { ApiClientError, api, describeError } from "@/lib/client";
import { cn } from "@/lib/utils";
import {
  PROFILE_SECTIONS,
  PROFILE_AVATAR_DECORATIONS,
  PROFILE_AVATAR_DECORATION_LABELS,
  PROFILE_EFFECTS,
  PROFILE_EFFECT_LABELS,
  PROFILE_FRAMES,
  PROFILE_FRAME_LABELS,
  PROFILE_NAME_TREATMENTS,
  PROFILE_NAME_TREATMENT_LABELS,
  type ProfilePresentationSelection,
} from "@/lib/profile-presentation";
import type {
  ProfileCopyView,
  ProfilePresentationOptions,
  ResolvedProfilePresentation,
} from "@/server/modules/profile-presentation";
import type { AccountAvatarView } from "@/server/modules/account-avatar";
import { Button } from "../ui/button";

export interface ProfileLookOption {
  key: string;
  name: string;
  note: string;
}

interface PreferencesResponse {
  profile_look: string;
  profile_bio: string;
  profile_presentation: ProfilePresentationSelection;
  profile_presentation_version: number;
}

function collectionFor(options: ProfilePresentationOptions, key: string) {
  if (!key.startsWith("collection:")) return null;
  const id = key.slice("collection:".length);
  return options.collections.find((collection) => collection.id === id) ?? null;
}

function selectedCopies(options: ProfilePresentationOptions, ids: string[]): ProfileCopyView[] {
  const favourites = options.copies.filter((copy) => copy.favourite);

  const byId = new Map(favourites.map((copy) => [copy.id, copy]));
  return ids
    .map((id) => byId.get(id))
    .filter((copy): copy is ProfileCopyView => Boolean(copy))
    .slice(0, 8);
}

function selectedBadges(options: ProfilePresentationOptions, ids: string[]) {
  const byId = new Map(options.badges.map((badge) => [badge.id, badge]));
  return ids
    .map((id) => byId.get(id))
    .filter((badge): badge is ProfilePresentationOptions["badges"][number] => Boolean(badge))
    .slice(0, 6);
}

function move<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const next = [...items];
  const target = index + direction;
  if (target < 0 || target >= next.length) return next;
  const [item] = next.splice(index, 1);
  if (item !== undefined) next.splice(target, 0, item);
  return next;
}

const presets: Record<
  string,
  Pick<ProfilePresentationSelection, "frame" | "effect" | "avatarDecoration" | "nameTreatment">
> = {
  quiet: { frame: "none", effect: "none", avatarDecoration: "none", nameTreatment: "plain" },
  binder: { frame: "hairline", effect: "edge", avatarDecoration: "stamp", nameTreatment: "boxed" },
  signal: { frame: "signal", effect: "none", avatarDecoration: "corner", nameTreatment: "wide" },
  night: { frame: "double", effect: "sheen", avatarDecoration: "ring", nameTreatment: "plain" },
};
type Audience = "personal" | "member" | "discord";
type PreviewSize = "full" | "compact" | "mobile";
function ProfilePreview({
  displayName,
  avatar,
  draft,
  look,
  bio,
  options,
  mode,
  audience = "personal",
}: {
  displayName: string;
  avatar: AccountAvatarView;
  draft: ProfilePresentationSelection;
  look: string;
  bio: string;
  options: ProfilePresentationOptions;
  mode: PreviewSize;
  audience?: Audience;
}) {
  const portrait = collectionFor(options, draft.portrait);
  const banner = collectionFor(options, draft.banner);
  const bannerUrl =
    draft.banner === "upload" ? (options.memberBanner?.src ?? null) : (banner?.bannerUrl ?? null);
  const pin = options.copies.find((item) => item.id === draft.featuredInstanceId) ?? null;
  const board = profileSharePresentation({
    version: 1,
    selection: draft,
    avatar,
    featured: pin,
    fallbackNotes: [],
    portrait: {
      key: draft.portrait,
      kind: portrait ? "collection" : "mascot",
      label: portrait?.name ?? "Foilbury Keeper",
      imageUrl: portrait?.logoUrl ?? null,
    },
    banner: {
      key: draft.banner,
      kind: draft.banner === "upload" ? "upload" : banner ? "collection" : "none",
      label: banner?.name ?? "Banner",
      imageUrl: bannerUrl,
      assetId: null,
    },
    badges: selectedBadges(options, draft.badgeIds).filter(
      (item) => audience === "personal" || !item.private,
    ),
    favourites: selectedCopies(options, draft.favouriteInstanceIds),
    collections: (draft.collectionIds ?? []).flatMap((id) =>
      options.collections.filter((c) => c.id === id),
    ),
    wishes: (draft.wishIds ?? []).flatMap((id) =>
      (options.wishes ?? []).filter((w) => w.id === id),
    ),
  });
  if (audience === "discord")
    return (
      <section className="discord-collector-preview">
        <h3>{displayName}</h3>
        <p>
          {
            (
              {
                quiet: "Quiet archive",
                night: "Night shelf",
                signal: "Signal room",
                binder: "Binder desk",
              } as Record<string, string>
            )[look]
          }
        </p>
        {pin && (
          <>
            <h4>Featured copy</h4>
            {pin.renderUrl && <img src={pin.renderUrl} alt="" width={160} />}
            <p>
              {pin.cardName} · {[...new Set([pin.variantName, pin.finish])].join(" · ")}
            </p>
          </>
        )}
        {board.badges.length > 0 && (
          <>
            <h4>Selected badges</h4>
            <p>{board.badges.map((b) => b.name).join(" · ")}</p>
          </>
        )}
        {bio && (
          <>
            <h4>Collector note</h4>
            <p>{bio.trim()}</p>
          </>
        )}
      </section>
    );
  return (
    <div
      className="exhibit"
      data-look={look}
      data-frame={board.frame}
      data-effect={board.effect}
      data-decor={board.avatar_decoration}
      data-name={board.name_treatment}
      data-compact={mode === "compact"}
      style={{
        maxWidth: mode === "mobile" ? "390px" : undefined,
        marginInline: "auto",
        width: "100%",
      }}
    >
      <CollectorSheet
        preview
        board={board}
        avatar={avatar.src}
        name={displayName}
        bio={bio.trim()}
        look={look}
        banner={bannerUrl}
      />
    </div>
  );
}

export default function ProfileCustomiser({
  displayName,
  avatar,
  initialLook,
  initialBio,
  looks,
  presentation,
  options,
}: {
  displayName: string;
  avatar: AccountAvatarView;
  initialLook: string;
  initialBio: string;
  looks: ProfileLookOption[];
  presentation: ResolvedProfilePresentation;
  options: ProfilePresentationOptions;
}) {
  const savedBase = useMemo(
    () => ({
      look: initialLook,
      bio: initialBio,
      selection: {
        ...presentation.selection,
        sections: presentation.selection.sections ?? [...PROFILE_SECTIONS],
        favouriteInstanceIds: presentation.favourites.map((c) => c.id),
        badgeIds: presentation.badges.map((c) => c.id),
        collectionIds: presentation.collections.map((c) => c.id),
        wishIds: presentation.wishes.map((w) => w.id),
        featuredInstanceId: presentation.featured?.id ?? null,
      },
      version: presentation.version,
    }),
    [initialLook, initialBio, presentation.selection, presentation.version],
  );
  const [look, setLook] = useState(initialLook);
  const [bio, setBio] = useState(initialBio);
  const [draft, setDraft] = useState<ProfilePresentationSelection>(savedBase.selection);
  const [saved, setSaved] = useState<{
    look: string;
    bio: string;
    selection: ProfilePresentationSelection;
    version: number;
  }>(savedBase);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [stale, setStale] = useState(false);
  const [chosenSize, setPreviewMode] = useState<PreviewSize | null>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    setNarrow(window.matchMedia("(max-width: 600px)").matches);
  }, []);
  const previewMode = chosenSize ?? (narrow ? "compact" : "full");
  const dialog = useRef<HTMLDialogElement>(null);
  const [proofMode, setProofMode] = useState<PreviewSize>("full");
  const [composing, setComposing] = useState(false);
  async function printDesign() {
    const print = document.querySelector("#collector-print");
    if (!print) return;
    await Promise.allSettled(Array.from(print.querySelectorAll("img"), (image) => image.decode()));
    if (document.querySelector("#collector-print") === print && dialog.current?.open)
      window.print();
  }
  const [audience, setAudience] = useState<Audience>("personal");
  const [tryBadge, setTryBadge] = useState("");
  const lockedBadge = options.locked?.find((item) => item.id === tryBadge);
  function openPreview(view: Audience) {
    setProofMode(chosenSize ?? "full");
    setComposing(true);
    setAudience(view);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  }
  const previewProps = { displayName, avatar, draft, look, bio, options, mode: previewMode };
  const sizes = (active: PreviewSize, choose: (size: PreviewSize) => void) => (
    <div className="profile-option-row" role="group" aria-label="Preview size">
      {(["full", "compact", "mobile"] as const).map((size) => (
        <button
          key={size}
          type="button"
          className="profile-option"
          data-selected={active === size}
          aria-pressed={active === size}
          onClick={() => choose(size)}
        >
          {active === size && <Check size={14} aria-hidden="true" />}
          {size[0]!.toUpperCase() + size.slice(1)}
        </button>
      ))}
    </div>
  );

  const sections = draft.sections ?? [...PROFILE_SECTIONS];
  const titles = {
    favourites: "Favourite shelf",
    collections: "Collections",
    badges: "Badges",
    wishes: "Wishlist",
  };
  const portraitOptions = options.collections.filter((collection) => Boolean(collection.logoUrl));
  const bannerOptions = options.collections.filter((collection) => Boolean(collection.bannerUrl));
  const favouriteCopies = options.copies.filter((copy) => copy.favourite);
  const currentFavourites = selectedCopies(options, draft.favouriteInstanceIds);
  const currentBadges = selectedBadges(options, draft.badgeIds);
  const dirty =
    look !== saved.look ||
    bio !== saved.bio ||
    JSON.stringify(draft) !== JSON.stringify(saved.selection);
  const remainingFavourites = favouriteCopies.filter(
    (copy) => !currentFavourites.some((item) => item.id === copy.id),
  );
  const remainingBadges = options.badges.filter(
    (badge) => !currentBadges.some((item) => item.id === badge.id),
  );

  function update<K extends keyof ProfilePresentationSelection>(
    key: K,
    value: ProfilePresentationSelection[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
    setNotice("");
  }

  function reset() {
    setTryBadge("");
    setLook(saved.look);
    setBio(saved.bio);
    setDraft(saved.selection);
    setError("");
    if (stale) {
      window.location.reload();
      return;
    }
    setNotice("Changes discarded. Your last saved composition is shown.");
  }

  async function loadLatest() {
    setBusy(true);
    setError("");
    try {
      const latest = await api<PreferencesResponse>("/api/v1/me/preferences");
      setSaved({
        look: latest.profile_look,
        bio: latest.profile_bio,
        selection: latest.profile_presentation,
        version: latest.profile_presentation_version,
      });
      setStale(false);
      setNotice(
        "Loaded the latest saved profile. Your unsaved edits are still here; save them to apply.",
      );
    } catch (cause) {
      setError(describeError(cause));
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("#customise [role=alert]")?.focus(),
      );
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api<PreferencesResponse>("/api/v1/me/preferences", {
        method: "PATCH",
        body: {
          profileLook: look,
          profileBio: bio.trim(),
          profilePresentation: draft,
          profilePresentationVersion: saved.version,
        },
      });
      const nextSelection = result.profile_presentation ?? draft;
      setSaved({
        look: result.profile_look ?? look,
        bio: result.profile_bio ?? bio.trim(),
        selection: nextSelection,
        version: result.profile_presentation_version ?? saved.version + 1,
      });
      setDraft(nextSelection);
      setBio(result.profile_bio ?? bio.trim());
      setLook(result.profile_look ?? look);
      setStale(false);
      setNotice("Profile saved. The composition, featured copy and shelf order are now live.");
      history.replaceState(history.state, "", "#collector");
      window.location.reload();
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.code === "profile_presentation_stale") {
        setStale(true);
      }
      setError(describeError(cause));
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("#customise [role=alert]")?.focus(),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="customise" className="profile-section profile-customiser">
      <div className="profile-section__head">
        <div>
          <h2 className="profile-section__title">Customise your profile</h2>
          <p className="profile-section__lede">
            Pick a copy, then choose what to show beside it. Changes stay on this page until you
            save.
          </p>
        </div>
      </div>

      {error || stale ? (
        <div className="error-box" role="alert" tabIndex={-1}>
          <p>{error || "Your profile changed elsewhere. Your edits are still here."}</p>
          {stale ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={loadLatest}
                disabled={busy}
              >
                Load latest saved profile
              </Button>
              <span className="text-sm">Your edits remain in the editor.</span>
            </div>
          ) : null}
        </div>
      ) : null}
      {notice ? (
        <div className="success-box" role="status">
          {notice}
        </div>
      ) : null}

      <div className="profile-customiser__layout">
        <div className="profile-customiser__controls" id="profile-choices">
          <div className="preview-shortcut">
            <button
              className="btn btn-secondary narrow-preview"
              type="button"
              onClick={() => openPreview("personal")}
            >
              Preview changes
            </button>
            <a className="underline" href="#profile-save">
              Save or cancel
            </a>
          </div>
          <fieldset className="profile-customiser__group">
            <legend>Starter look</legend>
            <div className="profile-look-picker">
              {looks.map((option) => (
                <label
                  key={option.key}
                  className={cn(
                    "profile-look profile-look-choice",
                    look === option.key && "is-selected",
                  )}
                  data-look={option.key}
                  data-selected={look === option.key}
                >
                  <input
                    type="radio"
                    name="profile-look"
                    value={option.key}
                    checked={look === option.key}
                    onChange={() => {
                      setLook(option.key);
                      setDraft((current) => ({ ...current, ...presets[option.key] }));
                      setNotice("");
                      setError("");
                    }}
                  />
                  <img
                    className="look-example"
                    src={
                      options.copies.find((c) => c.id === draft.featuredInstanceId)?.renderUrl ??
                      avatar.src
                    }
                    alt=""
                  />
                  <span className="profile-look__name">{option.name}</span>
                  <span className="profile-look__note">{option.note}</span>
                  {look === option.key ? (
                    <span className="flex items-center gap-1 text-sm">
                      <Check size={14} aria-hidden="true" />
                      Selected
                    </span>
                  ) : null}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Surface only</legend>
            <div className="profile-option-row">
              {looks.map((option) => (
                <button
                  key={option.key}
                  className="profile-option"
                  type="button"
                  aria-pressed={look === option.key}
                  data-selected={look === option.key}
                  onClick={() => setLook(option.key)}
                >
                  {look === option.key && <Check size={14} aria-hidden="true" />}
                  {option.name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="profile-customiser__group">
            <legend>Collector portrait</legend>
            <label className="field">
              <span>Collection affinity</span>
              <select
                value={draft.portrait}
                onChange={(event) => update("portrait", event.target.value)}
              >
                <option value="mascot">Foilbury Keeper</option>
                {portraitOptions.map((collection) => (
                  <option key={collection.id} value={`collection:${collection.id}`}>
                    {collection.name} mark
                  </option>
                ))}
              </select>
            </label>
            <p className="profile-customiser__hint">
              Separate from your account avatar. A collection mark shows affinity; it does not claim
              ownership of a card or collection.
            </p>
            <a className="btn btn-ghost btn-sm" href="/account/avatar">
              Change account avatar
            </a>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Banner</legend>
            <label className="field">
              <span>Banner artwork</span>
              <select
                value={draft.banner}
                onChange={(event) => update("banner", event.target.value)}
              >
                <option value="none">No banner</option>
                {options.memberBanner ? <option value="upload">Uploaded banner</option> : null}
                {bannerOptions.map((collection) => (
                  <option key={collection.id} value={`collection:${collection.id}`}>
                    {collection.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="profile-customiser__hint">
              Your banner stays private until you make a member link.
            </p>
            {draft.banner !== "none" && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={draft.bannerFocus != null}
                    onChange={(event) =>
                      update("bannerFocus", event.target.checked ? 50 : undefined)
                    }
                  />{" "}
                  Crop to the frame
                </label>
                {draft.bannerFocus != null && (
                  <label className="field">
                    Vertical focus · {draft.bannerFocus}%
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.bannerFocus}
                      onChange={(event) => update("bannerFocus", event.target.valueAsNumber)}
                    />
                  </label>
                )}
              </>
            )}
            <a className="btn btn-ghost btn-sm" href="/account/avatar#banner">
              {options.memberBanner ? "Replace banner" : "Upload a banner"}
            </a>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Frame</legend>
            <div className="profile-option-row">
              {PROFILE_FRAMES.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="profile-option"
                  data-selected={draft.frame === value}
                  aria-pressed={draft.frame === value}
                  onClick={() => update("frame", value)}
                >
                  {PROFILE_FRAME_LABELS[value]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Avatar decoration</legend>
            <div className="profile-option-row">
              {PROFILE_AVATAR_DECORATIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="profile-option"
                  data-selected={draft.avatarDecoration === value}
                  aria-pressed={draft.avatarDecoration === value}
                  onClick={() => update("avatarDecoration", value)}
                >
                  {PROFILE_AVATAR_DECORATION_LABELS[value]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Name treatment</legend>
            <div className="profile-option-row">
              {PROFILE_NAME_TREATMENTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="profile-option"
                  data-selected={draft.nameTreatment === value}
                  aria-pressed={draft.nameTreatment === value}
                  onClick={() => update("nameTreatment", value)}
                >
                  {PROFILE_NAME_TREATMENT_LABELS[value]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Optional effect</legend>
            <div className="profile-option-row">
              {PROFILE_EFFECTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="profile-option"
                  data-selected={draft.effect === value}
                  aria-pressed={draft.effect === value}
                  onClick={() => update("effect", value)}
                >
                  {PROFILE_EFFECT_LABELS[value]}
                </button>
              ))}
            </div>
            <p className="profile-customiser__hint">The frame and finish stay still.</p>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Featured copy</legend>
            <label className="field">
              <span>Exact owned copy</span>
              <select
                value={draft.featuredInstanceId ?? ""}
                onChange={(event) => update("featuredInstanceId", event.target.value || null)}
              >
                <option value="">No featured copy</option>
                {options.copies.map((copy) => (
                  <option key={copy.id} value={copy.id}>
                    {copy.cardName} · {copy.finish} · {copy.serial}
                  </option>
                ))}
              </select>
            </label>
            <p className="profile-customiser__hint">
              Choose from your newest 120 copies and saved picks. Your print stays first until you
              change it or give it up.
            </p>
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Show on your profile</legend>
            <p>Hidden sections stay out of new shares. Earlier links keep their saved layout.</p>
            <ol className="profile-order-list">
              {[...sections, ...PROFILE_SECTIONS.filter((key) => !sections.includes(key))].map(
                (key, index) => (
                  <li key={key}>
                    <label>
                      <input
                        type="checkbox"
                        checked={sections.includes(key)}
                        onChange={(e) =>
                          update(
                            "sections",
                            e.target.checked
                              ? [...sections, key]
                              : sections.filter((k) => k !== key),
                          )
                        }
                      />{" "}
                      {titles[key]}
                    </label>
                    {sections.includes(key) && (
                      <span className="profile-order-list__actions">
                        {([-1, 1] as const).map((d) => (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            key={d}
                            disabled={index + d < 0 || index + d >= sections.length}
                            aria-label={`Move ${titles[key]} ${d < 0 ? "up" : "down"}`}
                            onClick={() => update("sections", move(sections, index, d))}
                          >
                            {d < 0 ? "↑" : "↓"}
                          </button>
                        ))}
                      </span>
                    )}
                  </li>
                ),
              )}
            </ol>
          </fieldset>
          {(["collectionIds", "wishIds"] as const).map((key) => {
            const title = key === "collectionIds" ? "Collections" : "Wishlist";
            const available =
              key === "collectionIds" ? options.collections : (options.wishes ?? []);
            const ids = draft[key] ?? [];
            return (
              <fieldset key={key} className="profile-customiser__group">
                <legend>{title} · up to four</legend>
                {ids.map((id, index) => (
                  <div className="flex flex-wrap items-center gap-2" key={id}>
                    <span>{available.find((item) => item.id === id)?.name}</span>
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      aria-label={`Move ${available.find((item) => item.id === id)?.name} up in ${title}`}
                      disabled={!index}
                      onClick={() => update(key, move(ids, index, -1))}
                    >
                      Move up
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      aria-label={`Remove ${available.find((item) => item.id === id)?.name} from ${title}`}
                      onClick={() =>
                        update(
                          key,
                          ids.filter((x) => x !== id),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
                {available.length > ids.length && ids.length < 4 ? (
                  <label className="field">
                    <span>Add to {title.toLowerCase()}</span>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) update(key, [...ids, e.target.value]);
                      }}
                    >
                      <option value="">Choose an item</option>
                      {available
                        .filter((x) => !ids.includes(x.id))
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                    </select>
                  </label>
                ) : null}
                {!available.length && <a href="/play/collections">Explore collections</a>}
              </fieldset>
            );
          })}
          <fieldset className="profile-customiser__group">
            <legend>Favourite shelf order · up to eight</legend>
            {currentFavourites.length ? (
              <ol className="profile-order-list">
                {currentFavourites.map((copy, index) => (
                  <li key={copy.id}>
                    <span className="min-w-0">
                      <strong>{copy.cardName}</strong>
                      <small>
                        {copy.finish} · {copy.serial}
                      </small>
                    </span>
                    <span className="profile-order-list__actions">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Move ${copy.cardName} up`}
                        onClick={() =>
                          update(
                            "favouriteInstanceIds",
                            move(currentFavourites, index, -1).map((item) => item.id),
                          )
                        }
                        disabled={index === 0}
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Move ${copy.cardName} down`}
                        onClick={() =>
                          update(
                            "favouriteInstanceIds",
                            move(currentFavourites, index, 1).map((item) => item.id),
                          )
                        }
                        disabled={index === currentFavourites.length - 1}
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${copy.cardName} from the shelf`}
                        onClick={() =>
                          update(
                            "favouriteInstanceIds",
                            currentFavourites
                              .filter((item) => item.id !== copy.id)
                              .map((item) => item.id),
                          )
                        }
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="profile-customiser__hint">
                Choose from your favourites below. Removing a card here keeps it in your favourites.
              </p>
            )}
            {currentFavourites.length < 8 && remainingFavourites.length ? (
              <label className="field">
                <span>Add a favourite</span>
                <select
                  value=""
                  onChange={(event) => {
                    if (!event.target.value) return;
                    update("favouriteInstanceIds", [
                      ...currentFavourites.map((item) => item.id),
                      event.target.value,
                    ]);
                  }}
                >
                  <option value="">Choose a favourite</option>
                  {remainingFavourites.map((copy) => (
                    <option key={copy.id} value={copy.id}>
                      {copy.cardName} · {copy.finish}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </fieldset>

          <fieldset className="profile-customiser__group">
            <legend>Badge order</legend>
            {currentBadges.length ? (
              <ol className="profile-order-list">
                {currentBadges.map((badge, index) => (
                  <li key={badge.id}>
                    <span className="min-w-0">
                      <strong>{badge.name}</strong>
                      <small>{badge.category} · earned</small>
                    </span>
                    <span className="profile-order-list__actions">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Move ${badge.name} up`}
                        onClick={() =>
                          update(
                            "badgeIds",
                            move(currentBadges, index, -1).map((item) => item.id),
                          )
                        }
                        disabled={index === 0}
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Move ${badge.name} down`}
                        onClick={() =>
                          update(
                            "badgeIds",
                            move(currentBadges, index, 1).map((item) => item.id),
                          )
                        }
                        disabled={index === currentBadges.length - 1}
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${badge.name} from the profile`}
                        onClick={() =>
                          update(
                            "badgeIds",
                            currentBadges
                              .filter((item) => item.id !== badge.id)
                              .map((item) => item.id),
                          )
                        }
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="profile-customiser__hint">
                Earn a badge and it becomes available here. Only earned badges can be selected.
              </p>
            )}
            {currentBadges.length < 6 && remainingBadges.length ? (
              <label className="field">
                <span>Add a badge</span>
                <select
                  value=""
                  onChange={(event) => {
                    if (!event.target.value) return;
                    update("badgeIds", [
                      ...currentBadges.map((item) => item.id),
                      event.target.value,
                    ]);
                  }}
                >
                  <option value="">Choose an earned badge</option>
                  {remainingBadges.map((badge) => (
                    <option key={badge.id} value={badge.id}>
                      {badge.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </fieldset>

          {options.locked?.length ? (
            <fieldset className="profile-customiser__group">
              <legend>Locked badges · preview only</legend>
              <label className="field">
                Try a badge
                <select value={tryBadge} onChange={(event) => setTryBadge(event.target.value)}>
                  <option value="">Choose a locked badge</option>
                  {options.locked.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              {lockedBadge && (
                <div className="try-badge">
                  <AchievementBadgeArt
                    artKey={lockedBadge.artKey}
                    category={lockedBadge.category}
                    emblemUrl={lockedBadge.collectionLogoUrl}
                    name={lockedBadge.name}
                  />
                  <strong>{lockedBadge.name}</strong>
                  <p>{lockedBadge.description}</p>
                  <p>
                    {lockedBadge.progress} of {lockedBadge.target} · Locked. This preview stays out
                    of your saved profile.
                  </p>
                  <a href="/play/achievements" target="_blank" rel="noopener">
                    View progress in a new tab
                  </a>
                </div>
              )}
            </fieldset>
          ) : null}
          <label className="field profile-customiser__note">
            <span>Collector note</span>
            <textarea
              value={bio}
              maxLength={160}
              rows={3}
              onChange={(event) => {
                setBio(event.target.value);
                setError("");
                setNotice("");
              }}
            />
            <small>{160 - bio.length} characters left</small>
          </label>
        </div>

        <aside className="profile-customiser__preview" aria-label="Profile preview">
          <div className="profile-customiser__preview-head">
            <h3>Live preview</h3>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => openPreview("personal")}
            >
              Open preview
            </button>
          </div>
          {sizes(previewMode, setPreviewMode)}
          <div className="draft-scroll" tabIndex={0} role="region" aria-label="Your current design">
            <ProfilePreview {...previewProps} />
          </div>
          <button className="btn btn-secondary" type="button" onClick={() => openPreview("member")}>
            Share or export
          </button>
          <a className="narrow-preview underline" href="#profile-choices">
            Edit choices
          </a>
        </aside>
      </div>
      <dialog
        className="profile-proof"
        ref={dialog}
        aria-labelledby="proof-heading"
        onClose={() => {
          setComposing(false);
          setAudience("personal");
        }}
      >
        <div className="proof-tools">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="proof-heading">Share or export</h3>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => dialog.current?.close()}
            >
              Back to editing
            </button>
          </div>
          <label>
            Destination{" "}
            <select
              value={audience}
              onChange={(event) => setAudience(event.target.value as Audience)}
            >
              <option value="personal">Private print or PDF</option>
              <option value="member">Foilbury members</option>
              <option value="discord">Discord · private preview</option>
            </select>
          </label>
          {audience !== "discord" && sizes(proofMode, setProofMode)}
          {audience === "personal" ? (
            <>
              <p>
                Print only your chosen design. Keep this copy private. It can include restricted
                artwork.
              </p>
              <button className="btn btn-secondary" type="button" onClick={printDesign}>
                Print or save PDF
              </button>
            </>
          ) : audience === "member" ? (
            <>
              <p>
                Your snapshot includes your avatar, name and note. Private badges stay out. Members
                see only the collections and artwork they can open.
              </p>
              {dirty || stale ? (
                <p>Save your changes before making a link.</p>
              ) : (
                <ShareLinkButton label="Create member link" kind="profile" />
              )}
            </>
          ) : (
            <p>
              Only you can see this draft. Discord checks the channel and collection permissions
              when you share there. Public channels get counts only. Nothing is sent here.
            </p>
          )}
        </div>
        <div className="proof-sheet" key={audience}>
          {composing && <ProfilePreview {...previewProps} mode={proofMode} audience={audience} />}
        </div>
      </dialog>
      {composing &&
        audience === "personal" &&
        createPortal(
          <div id="collector-print" aria-hidden="true">
            <ProfilePreview {...previewProps} mode={proofMode} />
          </div>,
          document.body,
        )}
      <div className="profile-customiser__footer" id="profile-save">
        <p className="profile-customiser__state" role="status">
          {dirty ? "Unsaved changes" : "All changes saved"}
        </p>
        <div className="profile-customiser__actions">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              reset();
              location.hash = "collector";
            }}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button type="button" variant="secondary" onClick={reset} disabled={busy || !dirty}>
            <RotateCcw size={15} aria-hidden="true" /> Discard changes
          </Button>
          <Button type="button" onClick={save} disabled={busy || !dirty || stale}>
            {busy ? (
              <Loader2 className="animate-spin" size={15} aria-hidden="true" />
            ) : (
              <Save size={15} aria-hidden="true" />
            )}
            {busy ? "Saving" : "Save profile"}
          </Button>
        </div>
      </div>
    </section>
  );
}
