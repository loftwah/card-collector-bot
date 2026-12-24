import AchievementBadge from "./AchievementBadgeArt";
import type { ProfileSharePresentation } from "../../server/modules/profile-presentation";
import { PROFILE_SECTIONS } from "../../lib/profile-presentation";
interface Props {
  board: ProfileSharePresentation;
  avatar: string;
  name: string;
  bio: string;
  look: string;
  banner: string | null;
  owner?: boolean;
  hasCopies?: boolean;
  chosen?: boolean;
  serial?: string;
  copyId?: string;
  preview?: boolean;
}

export default function CollectorSheet(props: Props) {
  const {
    board,
    avatar,
    name,
    bio,
    banner,
    owner = false,
    hasCopies,
    chosen,
    serial,
    copyId,
    preview = false,
  } = props;
  const card = board.featured;
  const sections = board.sections ?? PROFILE_SECTIONS;
  const favourites = board.favourites.filter(
    (c) => !card || c.card_id !== card.card_id || c.render_url !== card.render_url,
  );

  const names = {
    favourites: board.selectedFavourites ? "Pinned favourites" : "Recent favourites",
    badges: board.selectedBadges ? "Chosen badges" : "Earned badges",
    collections: "Collections",
    wishes: "On the wishlist",
  };
  const items = {
    favourites,
    collections: board.collections ?? [],
    badges: board.badges,
    wishes: board.wishes ?? [],
  };
  const Print = owner && copyId ? "a" : "div";
  const Title = owner && !preview ? "h1" : "h2";
  return (
    <div
      className="exhibit-sheet"
      onErrorCapture={(event) => {
        const image = event.target;
        if (image instanceof HTMLImageElement && !image.classList.contains("exhibit-avatar"))
          image.hidden = true;
      }}
    >
      {banner && (
        <img
          key={banner}
          src={banner}
          alt=""
          className="exhibit-banner"
          style={
            board.banner_focus != null
              ? {
                  objectFit: "cover",
                  objectPosition: `50% ${board.banner_focus}%`,
                  height: "clamp(6rem,22cqw,18rem)",
                }
              : undefined
          }
        />
      )}
      <div className="exhibit-intro">
        <div className="exhibit-person">
          <div className="exhibit-id">
            <img
              className="exhibit-avatar"
              width="80"
              height="80"
              src={avatar}
              alt=""
              data-avatar-img
              data-fallback-src="/avatars/default/keeper-256.png"
            />
            <Title>{name}</Title>
          </div>
          {board.portrait?.kind === "collection" && board.portrait.image_url && (
            <p className="emblem">
              <img key={board.portrait.image_url} src={board.portrait.image_url} alt="" />
              {board.portrait.label}
            </p>
          )}
          {bio && <blockquote>{bio}</blockquote>}
          {!card && owner && !preview && (
            <div>
              <h2>Which card would you show first?</h2>
              <a className="btn btn-secondary" href={hasCopies ? "#customise" : "/play/collection"}>
                {hasCopies ? "Choose a featured print" : "Choose a favourite"}
              </a>
            </div>
          )}
          {card && (
            <div className="exhibit-title">
              {card.collection_name && (
                <p className="emblem">
                  {card.collection_logo_url && <img src={card.collection_logo_url} alt="" />}
                  {card.collection_name}
                </p>
              )}
              <h2>{card.card_name}</h2>
              <p>{[...new Set([card.variant_name, card.finish])].filter(Boolean).join(" · ")}</p>
              {owner && copyId && (
                <a href={`/play/card/${copyId}`}>
                  {chosen ? "Inspect pinned copy" : "Inspect suggested copy"} <span>{serial}</span>{" "}
                  →
                </a>
              )}
            </div>
          )}
          {!owner && !preview && (
            <p className="captured">
              Saved at the time of sharing. The collection may have changed.
            </p>
          )}
        </div>
        {card && (
          <Print
            className="exhibit-art"
            href={owner && copyId ? `/play/card/${copyId}` : undefined}
            aria-label={
              owner && copyId ? `Inspect ${card.card_name}, ${card.finish}, ${serial}` : undefined
            }
          >
            {card.render_url ? (
              <img
                width="750"
                height="1050"
                key={card.render_url}
                src={card.render_url}
                alt={`${card.card_name}, ${card.finish}`}
              />
            ) : (
              <p>Print image unavailable</p>
            )}
            {preview && card.render_url && (
              <span className="missing-print">Print image unavailable</span>
            )}
          </Print>
        )}
      </div>
      {sections.map(
        (key) =>
          items[key]?.length > 0 && (
            <section key={key} className="exhibit-section" data-shelf={key}>
              <h2>{names[key]}</h2>
              <div className="exhibit-row">
                {key === "favourites" &&
                  favourites.map((c, index) => (
                    <figure key={c.card_id + index}>
                      {c.render_url && (
                        <img
                          className="print"
                          src={c.render_url}
                          alt=""
                          loading={preview ? "eager" : "lazy"}
                        />
                      )}
                      <figcaption>
                        {c.card_name}
                        <small>{c.finish}</small>
                      </figcaption>
                    </figure>
                  ))}
                {key === "wishes" &&
                  items.wishes.map((c) => (
                    <figure key={c.id}>
                      {c.image && (
                        <img
                          className="print"
                          src={c.image}
                          alt=""
                          loading={preview ? "eager" : "lazy"}
                        />
                      )}
                      <figcaption>
                        {c.name}
                        <small>{c.finish ?? "Any finish"}</small>
                      </figcaption>
                    </figure>
                  ))}
                {key === "collections" &&
                  items.collections.map((c) => (
                    <figure key={c.id}>
                      {(c.logoUrl || c.bannerUrl) && (
                        <img className="mark" src={c.logoUrl ?? c.bannerUrl!} alt="" />
                      )}
                      <figcaption>{c.name}</figcaption>
                    </figure>
                  ))}
                {key === "badges" &&
                  board.badges.map((b) => (
                    <figure key={b.id}>
                      <AchievementBadge
                        name={b.name}
                        artKey={b.art_key}
                        category={b.category}
                        earned
                        size={72}
                        emblemUrl={b.collection_logo_url}
                      />
                      <figcaption>{b.name}</figcaption>
                    </figure>
                  ))}
              </div>
            </section>
          ),
      )}
    </div>
  );
}
