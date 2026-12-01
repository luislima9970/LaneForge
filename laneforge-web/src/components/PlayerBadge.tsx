import "./PlayerBadge.css";

type Props = {
  username?: string | null;
  avatarUrl?: string | null;
  side?: "left" | "right";
  empty?: boolean;
};

export function PlayerBadge({
  username,
  avatarUrl,
  side = "left",
  empty = false,
}: Props) {
  const initials = username?.slice(0, 2).toUpperCase() ?? "?";
  const name = empty ? "Waiting…" : username ? `@${username}` : "Player";

  return (
    <div className="player-badge" data-side={side} data-empty={empty}>
      <div className="player-badge-body">
        <span className="player-badge-stripe" aria-hidden="true" />
        <span className="player-badge-stripe player-badge-stripe--thin" aria-hidden="true" />

        <div className="player-badge-avatar">
          {empty ? (
            <span aria-hidden="true">?</span>
          ) : avatarUrl ? (
            <img src={avatarUrl} alt="" />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </div>

        <p className="player-badge-name" title={name}>{name}</p>
      </div>
    </div>
  );
}

