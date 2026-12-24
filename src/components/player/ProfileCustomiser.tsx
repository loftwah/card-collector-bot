"use client";

import { useMemo, useState } from "react";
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

function ProfilePreview({
  displayName,
  avatar,
  draft,
  look,
  bio,
  options,
  mode,
}: {
  displayName: string;
  avatar: AccountAvatarView;
  draft: ProfilePresentationSelection;
  look: string;
  bio: string;
  options: ProfilePresentationOptions;
  mode: "compact" | "full";
}) {
  const portrait = collectionFor(options, draft.portrait);
  const banner = collectionFor(options, draft.banner);
  const uploadedBanner = options.memberBanner?.src ?? null;
  const featured = options.copies.find((copy) => copy.id === draft.featuredInstanceId) ?? null;
  const favourites = (
    draft.sections?.includes("favourites")
      ? selectedCopies(options, draft.favouriteInstanceIds)
      : []
  ).filter((copy) => copy.id !== featured?.id);
  const badges = draft.sections?.includes("badges") ? selectedBadges(options, draft.badgeIds) : [];
  const bannerUrl = draft.banner === "upload" ? uploadedBanner : (banner?.bannerUrl ?? null);

  return (
    <div
      className={cn("profile-preview", mode === "compact" && "profile-preview--compact")}
      data-profile-look={look}
      data-profile-frame={draft.frame}
      data-avatar-decoration={draft.avatarDecoration}
      data-name-treatment={draft.nameTreatment}
      data-profile-effect={draft.effect}
      aria-label="Live profile preview"
    >
      <div className="profile-preview__hero">
        {bannerUrl ? (
          <img className="profile-preview__banner" src={bannerUrl} alt="" aria-hidden="true" />
        ) : null}
        <div className="profile-preview__identity">
          <span className="profile-avatar profile-avatar--image" aria-hidden="true">
            <img
              src={avatar.src}
              srcSet={avatar.srcSet ?? undefined}
              sizes="48px"
              alt=""
              width="48"
              height="48"
              data-avatar-img
              data-fallback-src="/avatars/default/keeper-256.png"
            />
          </span>
          <div className="min-w-0">
            <p className="profile-preview__name">{displayName}</p>
            <p className="profile-preview__meta">
              {look} · {featured ? "featured copy" : "no featured copy"}
            </p>
            <p className="profile-affinity">
              <img
                src={portrait?.logoUrl ?? "/avatars/default/keeper-256.png"}
                alt=""
                width="18"
                height="18"
              />
              <span>{portrait?.name ?? "Foilbury Keeper"}</span>
            </p>
          </div>
        </div>
        {bio ? <p className="profile-preview__bio">{bio}</p> : null}
      </div>

      <div className="profile-preview__feature">
        {featured ? (
          <>
            <div className="profile-preview__card">
              {featured.renderUrl ? (
                <img
                  src={featured.renderUrl}
                  alt={`${featured.cardName} preview`}
                  width="300"
                  height="420"
                />
              ) : (
                <span className="card-face-fallback">{featured.cardName.charAt(0)}</span>
              )}
            </div>
            <div className="profile-preview__copy">
              <p className="profile-preview__card-name">{featured.cardName}</p>
              <p className="profile-preview__card-meta">
                {featured.finish && featured.finish !== featured.variantName
                  ? `${featured.variantName} · ${featured.finish}`
                  : featured.variantName}
              </p>
              <p className="profile-preview__serial">{featured.serial}</p>
              <span className="badge badge-signal">Exact owned copy</span>
            </div>
          </>
        ) : (
          <p className="profile-preview__empty">Choose an owned copy to feature here.</p>
        )}
      </div>

      {mode === "full" ? (
        <>
          <div className="profile-preview__shelf" aria-label="Favourite shelf">
            {favourites.length ? (
              favourites.slice(0, 4).map((copy) => (
                <div className="profile-preview__shelf-card" key={copy.id}>
                  {(copy.thumbnailUrl ?? copy.renderUrl) ? (
                    <img
                      src={copy.thumbnailUrl ?? copy.renderUrl ?? ""}
                      alt=""
                      width="120"
                      height="168"
                      loading="lazy"
                    />
                  ) : (
                    <span className="card-face-fallback">{copy.cardName.charAt(0)}</span>
                  )}
                  <p>{copy.cardName}</p>
                  <span>{copy.finish}</span>
                </div>
              ))
            ) : (
              <p className="profile-preview__empty">Favourite cards appear on your shelf.</p>
            )}
          </div>
          {badges.length ? (
            <div className="profile-preview__badges" aria-label="Selected badges">
              {badges.map((badge) => (
                <span className="badge" key={badge.id}>
                  {badge.name}
                </span>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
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
  const [previewMode, setPreviewMode] = useState<"compact" | "full">("full");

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
    setLook(saved.look);
    setBio(saved.bio);
    setDraft(saved.selection);
    setError("");
    setStale(false);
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
        const details = cause.details as
          | { current_version?: number; current_presentation?: ProfilePresentationSelection }
          | undefined;
        if (details?.current_presentation) {
          setSaved((current) => ({
            ...current,
            selection: details.current_presentation!,
            version: details.current_version ?? current.version,
          }));
        }
      }
      setError(describeError(cause));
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
        <span className="badge">Saved to this Bot</span>
      </div>

      {error ? (
        <div className="error-box" role="alert">
          <p>{error}</p>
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
        <div className="profile-customiser__controls">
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
                      setNotice("");
                      setError("");
                    }}
                  />
                  <span className="profile-look__name">{option.name}</span>
                  <span className="profile-look__note">{option.note}</span>
                  {look === option.key ? <Check size={14} aria-hidden="true" /> : null}
                </label>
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
              Uploaded banners are private member assets until you explicitly share a profile
              snapshot.
            </p>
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
                        disabled={currentFavourites.length <= 1}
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
                        disabled={currentBadges.length <= 1}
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
            <div className="profile-option-row" role="group" aria-label="Preview size">
              <button
                type="button"
                className="profile-option"
                data-selected={previewMode === "compact"}
                aria-pressed={previewMode === "compact"}
                onClick={() => setPreviewMode("compact")}
              >
                Compact
              </button>
              <button
                type="button"
                className="profile-option"
                data-selected={previewMode === "full"}
                aria-pressed={previewMode === "full"}
                onClick={() => setPreviewMode("full")}
              >
                Full
              </button>
            </div>
          </div>
          <ProfilePreview
            displayName={displayName}
            avatar={avatar}
            draft={draft}
            look={look}
            bio={bio}
            options={options}
            mode={previewMode}
          />
          <p className="profile-customiser__hint">
            Section order · {sections.map((k) => titles[k]).join(" → ") || "None"}. Empty sections
            stay hidden.
          </p>
        </aside>
      </div>

      <div className="profile-customiser__footer">
        <p className="profile-customiser__state" role="status">
          {dirty ? "Unsaved changes" : "All changes saved"}
        </p>
        <div className="profile-customiser__actions">
          <Button type="button" variant="secondary" onClick={reset} disabled={busy || !dirty}>
            <RotateCcw size={15} aria-hidden="true" /> Discard changes
          </Button>
          <Button type="button" onClick={save} disabled={busy || !dirty}>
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
