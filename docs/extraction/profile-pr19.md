# Profile PR #19 extraction

## Source

- Repository: `Jokersochi/Jokersochi`
- Pull request: [#19 — Prevent jail move cards from granting start bonus](https://github.com/Jokersochi/Jokersochi/pull/19)
- Source branch: `codex/update-rust-code-style-and-practices`
- Source head SHA: `da5ab8d46b8c02de42a08b394dfe6eca409d4ddc`
- Source disposition: closed without merge

## Canonical destination

- Repository: `Jokersochi/monopolylux`
- Baseline SHA: `c339f853127c15a4da2ca8432bb93b80d8201550`
- Portfolio cleanup tracker: [Jokersochi/Jokersochi#59](https://github.com/Jokersochi/Jokersochi/issues/59)

## Extraction decision

PR #19 fixed an important gameplay invariant: a forced move to jail must not award the reward for passing Start. Its implementation targeted the legacy profile-repository architecture in `js/player.js`, `server/player.js`, and `server/gameInstance.js`.

Those files are not copied. MonopolyLux already represents forced jail movement as the typed `goToJail` effect in both the client store and the server card engine. The unique, still-valid value from PR #19 is preserved as regression coverage against the canonical implementation.

## Preserved behavior

- Client: the `c6` chance card moves the player to jail, resets `jailTurns`, and leaves money unchanged.
- Server: the `goToJail` effect has the same invariant and does not mutate the input state.
- Control case: a normal forward `moveTo` wrap across Start still awards the configured reward.

## Explicitly not imported

- `js/config.js`
- `js/game.js`
- `js/player.js`
- `server/gameInstance.js`
- `server/player.js`
- the legacy `collectMoney` flag API

## Verification gates

Before merge, the destination PR must pass:

- `npm ci`
- `npm test`
- `npm run lint`
- `npm run build`

Record the merged destination PR and SHA in profile issue #59 before deleting any retained source branch.
