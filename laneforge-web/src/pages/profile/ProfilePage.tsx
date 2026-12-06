import { useState } from "react";
import { DeckBuilder } from "../../components/DeckBuilder";
import { useDeck } from "../../hooks/useDeck";
import { useProfile } from "../../hooks/useProfile";
import { BackgroundEffect } from "../../effects/BackgroundEffect";
import { ProfileHeader } from "./ProfileHeader";
import { AvatarPickerDialog } from "./AvatarDialog";
import "../../styles/animations.css";
import "./ProfilePage.css";

export function ProfilePage() {
  const { profile, loading, loadError, selectAvatar, savingAvatar, avatarError } =
    useProfile();
  const { cards, selectedDeck, placeCard, removeCard } = useDeck();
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
            <ProfileHeader
              profile={profile}
              onAvatarClick={() => setPickerOpen(true)}
            />

            <AvatarPickerDialog
              open={pickerOpen}
              onClose={() => setPickerOpen(false)}
              profile={profile}
              onSelect={selectAvatar}
              saving={savingAvatar}
              error={avatarError}
            />

            <DeckBuilder
              collection={cards}
              cards={selectedDeck?.cards ?? []}
              onPlaceCard={placeCard}
              onRemoveCard={removeCard}
            />
          </>
        )}
      </div>
    </main>
  );
}

