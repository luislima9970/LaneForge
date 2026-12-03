# LaneForge Beta Game Rules

## Match setup

- Each player starts with a **15 HP Forge** equipped with **Overcharge**.
- Both players use the same fixed **12-card deck**, shuffled independently. Each card has an Energy cost and a Power value.
- Each player draws **3 cards** before round 1. Hands and deck order are private.
- The board starts empty. Each of the **3 lanes** has **4 card slots per player**. Played cards stay in their lanes for the rest of the match.
- A match lasts up to **10 rounds**.

## Round sequence

1. **Draw and refill.** Each player draws 1 card at the start of the round, including round 1. If their deck is empty, they skip the draw. Each player's Energy refills to the round number, capped at **6**. Unspent Energy expires at the end of the round.
2. **Plan.** Each player secretly chooses which cards to play and where to place them. Plays must fit the player's available Energy and lane slots. A player can also choose to activate Overcharge or pass by submitting an empty plan.
3. **Lock in.** A valid plan becomes final when the player locks it in. The opponent can see that the player is ready. Card selections, lane choices, and Forge activations stay private until both players lock in. An invalid plan stays unlocked so the player can correct it.
4. **Reveal.** Place both players' committed cards, then apply any Overcharge activations.
5. **Score.** Compare each player's total Power in each lane, including any Overcharge bonus. The higher total wins that lane. Equal totals tie.
6. **Deal damage.** A player who wins at least two lanes deals the round's damage to the opposing Forge. If neither player wins two lanes, both Forges take zero round damage. Remove the Overcharge bonus, then finish the match or advance to the next round.

| Round | Energy per player | Damage to the losing Forge |
| --- | ---: | ---: |
| 1 | 1 | 1 |
| 2 | 2 | 2 |
| 3 | 3 | 3 |
| 4 | 4 | 4 |
| 5 | 5 | 5 |
| 6–10 | 6 | 5 |

## Forge ability — Overcharge

- **Cost.** Pay **2 HP** from your own Forge. Your Forge must have at least **3 HP** to activate.
- **Limit.** Once per player per match.
- **Target.** Choose one lane where you will have at least one friendly card after placements. A card committed this round can make the lane eligible.
- **Timing.** Choose the lane in your secret plan. Pay the HP cost and apply the bonus after both players' cards are placed, before lane scoring.
- **Effect.** Add **+3 Power** to your total in the chosen lane for this round's scoring only. The bonus expires even if the round deals no damage.

## Winning the match

1. If your opponent's Forge reaches **0 HP** or lower, you win immediately.
2. If both Forges survive round 10, the player with more Forge HP wins.
3. If Forge HP is tied, the player with more total card Power across all three lanes wins. Overcharge has already expired.
4. If total card Power is also tied, the match ends in a draw.

## Sprint 3 scope

Sprint 3 covers a complete match from the existing two-player lobby through the final result. Both players use the same fixed starter deck and Overcharge. Reposition is a candidate for a later sprint, along with individual card abilities, deck building, and lane modifiers.

### Playtest checks

- Players can lock in without seeing each other's selections.
- A tied lane counts as a win for neither player. One lane win each and one tie deals no damage.
- Overcharge can flip a round, applies once per player, and expires before the next round or final tiebreaker.
- Round damage stays at 5 from round 5 onward. Energy stays at 6 from round 6 onward. An empty deck skips the draw.
- A shattered Forge ends the match immediately. A full ten-round match can end by Forge HP, total Power, or a draw.
