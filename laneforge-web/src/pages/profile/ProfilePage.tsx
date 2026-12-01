import { useState } from "react";
import { useProfile } from "../../hooks/useProfile";
import { BackgroundEffect } from "../../effects/BackgroundEffect";
import { ProfileHeader } from "./ProfileHeader";
import { AvatarPickerDialog } from "./AvatarDialog";
import "../../styles/animations.css"
import "./ProfilePage.css";

export function ProfilePage() {
  const { profile, loading, loadError, selectAvatar, savingAvatar, avatarError } =
    useProfile();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <main className="profile-page">
      <BackgroundEffect effectId="forge-sky" />

      <div className="profile-content">
        <a className="profile-back" href="/">Back to home</a>

        {loading && <p role="status">Loading profile…</p>}
        {loadError && <p className="profile-error" role="alert">{loadError}</p>}

        {profile && (
          <>
            <ProfileHeader profile={profile} onAvatarClick={() => setPickerOpen(true)} />
            <AvatarPickerDialog
              open={pickerOpen}
              onClose={() => setPickerOpen(false)}
              profile={profile}
              onSelect={selectAvatar}
              saving={savingAvatar}
              error={avatarError}
            />
          </>
        )}
      </div>
    </main>
  );
}

