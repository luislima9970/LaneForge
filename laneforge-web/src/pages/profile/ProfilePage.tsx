import { useId, useState } from "react";
import { DeckEditor } from "../../components/decks/DeckEditor";
import { DeckSelector } from "../../components/decks/DeckSelector";
import { BackgroundEffect } from "../../effects/BackgroundEffect";
import { useDeck } from "../../hooks/useDeck";
import { useProfile } from "../../hooks/useProfile";
import { AvatarPickerDialog } from "./AvatarDialog";
import { ProfileHeader } from "./ProfileHeader";
import "../../styles/animations.css";
import "./ProfilePage.css";

function ProfileDecks() {
  const {
    cards,
    forges,
    decks,
    selectedDeck,
    selectedId,
    selectedDeckId,
    isDraft,
    selectDeck,
    selectDeckForPlay,
    createDeck,
    saveDeck,
    setName,
    setForge,
    placeCard,
    removeCard,
    loading,
    error,
    actionError,
    saving,
    selecting,
  } = useDeck();

  const [builderOpen, setBuilderOpen] = useState(true);
  const editorId = useId();
  const isSelectedForPlay = selectedDeck?.id === selectedDeckId;
  const readOnly = !isDraft || saving || selecting;

  return (
    <section className="deck-builder" aria-labelledby="profile-decks-title">
      <h2 id="profile-decks-title">Decks</h2>

      {loading && <p role="status">Loading your decks and cards…</p>}
      {error && <p className="profile-error" role="alert">{error}</p>}

      {!loading && !error && (
        <>
          <DeckSelector
            decks={decks}
            selectedId={selectedId}
            onSelect={(id) => {
              selectDeck(id);
              setBuilderOpen(true);
            }}
            onCreate={() => {
              createDeck();
              setBuilderOpen(true);
            }}
          />

          {selectedDeck && (
            <>
              <div className="deck-builder__controls">
                <button
                  type="button"
                  aria-expanded={builderOpen}
                  aria-controls={editorId}
                  onClick={() => setBuilderOpen((open) => !open)}
                >
                  {builderOpen ? "Minimize builder" : "Expand builder"}
                </button>

                {isDraft ? (
                  <button
                    type="button"
                    disabled={saving || selecting}
                    onClick={() => void saveDeck()}
                  >
                    {saving ? "Saving…" : "Save deck"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving || selecting || isSelectedForPlay}
                    onClick={() => void selectDeckForPlay(selectedDeck.id)}
                  >
                    {isSelectedForPlay
                      ? "Selected for matches"
                      : selecting
                        ? "Selecting…"
                        : "Use for matches"}
                  </button>
                )}
              </div>

              {actionError && (
                <p className="profile-error" role="alert">{actionError}</p>
              )}

              <div id={editorId} hidden={!builderOpen}>
                <div className="deck-builder__controls">
                  <label>
                    Deck name
                    <input
                      value={selectedDeck.name}
                      readOnly={readOnly}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </label>
                </div>

                <DeckEditor
                  deck={selectedDeck}
                  collection={cards}
                  forges={forges}
                  onForgeChange={setForge}
                  onPlaceCard={placeCard}
                  onRemoveCard={removeCard}
                  readOnly={readOnly}
                />
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

export function ProfilePage() {
  const { profile, loading, loadError, selectAvatar, savingAvatar, avatarError } =
    useProfile();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <main className="profile-page">
      <BackgroundEffect effectId="forge-background" />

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

            <ProfileDecks />
          </>
        )}
      </div>
    </main>
  );
}