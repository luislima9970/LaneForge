import type { Profile } from "../../hooks/useProfile";

type Props = { profile: Profile; onAvatarClick: () => void };

export function ProfileHeader({ profile, onAvatarClick }: Props) {
  const initials = profile.username?.slice(0, 2).toUpperCase() ?? "?";

  return (
    <header className="profile-heading">
      <button
        className="profile-avatar-trigger"
        type="button"
        aria-label="Choose your avatar"
        aria-haspopup="dialog"
        onClick={onAvatarClick}
      >
        <span className="profile-avatar-circle">
          {profile.equippedAvatar ? (
            <img src={profile.equippedAvatar.imageUrl} alt="" />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </span>
        <span className="profile-avatar-edit" aria-hidden="true">✎</span>
      </button>

      <h1>
        {profile.username ? (
          <>
            <span className="profile-at">@</span>
            {profile.username}
          </>
        ) : (
          "Your profile"
        )}
      </h1>
    </header>
  );
}

