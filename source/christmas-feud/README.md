# Christmas Feud

Interactive classroom adaptations of the supplied Christmas Feud, Christmas Feud 2, and Christmas Songs Feud PowerPoints. Original question sets © 2013 Not Just for Elementary. The three supplied games contain nine main rounds and fifteen final-round questions. Original answers and point values are preserved.

## Classroom play

Choose a game, enter two team names, and choose which team starts. The large turn banner names the active team. Correct answers immediately give that team the printed points and another guess. Rotate students within the team so everyone participates. Press **X Wrong answer** for a miss: the buzzer and red X play, one shared miss is added, and the other team takes over.

After **five shared misses**, all remaining answers appear without earning points. A round also ends when all answers are guessed. Next round alternates the starting team. Each revealed answer identifies the team that earned it; automatically revealed answers say **Not scored**. Tap a team scorecard to change the turn manually when needed.

Both teams write one answer per question during the same **90-second final round** (adjustable in setup or Teacher controls). Use one writer and one sheet per team. After collecting the sheets, choose the matching response or **No match · 0** for each question. Both teams can earn points for the same answer. **Mark rest 0** fills only still-unmarked responses. Replacing a selection replaces its points, so it cannot double-score.

**+ / − Points** beside each scorecard provides quick adjustments and a custom add/subtract amount. Teacher controls can also set an exact total. Undo restores the last game action, including a fifth miss or manual correction. Final totals include each team's earned main-round answers, final-round selections, and teacher adjustments.

## Saved games and editing

Current progress, undo history, settings, and edited question packs are stored in localStorage, specific to the browser and website address. The Sites and GitHub versions have identical game files, but saved sessions do not transfer between their addresses. Old version-one sessions migrate to classroom rules while retaining banked scores, manual adjustments, and final-round answers. Previously unbanked revealed answers receive no retroactive points; the host can apply any necessary correction. The old saved session remains as a backup.

Game snapshots preserve their question set, so edits apply only to new games. The editor can create or duplicate packs, add questions and answers, modify points, restore originals, and import/export validated JSON backups. No student accounts or personal roster data are collected.

Audience sync uses BroadcastChannel with a storage-event fallback. It is intended for a second display attached to the same computer and browser profile. Teacher keys and scoring controls remain on the host screen. Cross-device remote control is not supported.

## Printable materials

Teacher Menu links to both original-game PDFs:

- `dist/assets/Christmas-Feud-All-Answer-Keys.pdf`: six-page teacher key for all three games, including points and accepted equivalents.
- `dist/assets/Christmas-Feud-Final-Answer-Sheets.pdf`: three pages, one per game, with two identical half-page team sheets. Print the selected page and cut across the center. No answers or point values are printed on student sheets.

Custom browser edits do not change these original-game PDFs. Regenerate both from `dist/data.js` with `python scripts/make-answer-keys.py` (ReportLab and pypdf required).

## Development and validation

Buildless ES modules live in `dist/`. All assets are local. Serve that directory over HTTP; opening index.html as a file may block module loading. `.openai/hosting.json` declares the static output and Site identity.

Run `npm test`, `node --check dist/app.js`, and `node --check dist/paper-view.js`. The engine suite covers ownership and immediate scores, alternating turns, five shared misses with unscored reveals, early round completion, alternate starters, snapshot/undo restoration, score adjustments, final-round timing/scoring, migration, and invalid inputs. Browser QA covered reveals, miss/turn changes, the fifth miss, Undo, next-round starter, quick and custom point adjustments, teacher-key scoring, audience synchronization, timer start/pause, same-answer final points, final totals, and save/resume after reload.

The original PowerPoint audio was converted to MP3 for browser playback. Audio begins only after a user action. Wrong-answer audio has a Web Audio buzzer fallback, and Teacher controls include Test buzzer. Muted and zero-volume states show a message when the host tries the buzzer. Reduced-motion preferences suppress decorative animations.

## Papercut holiday theater

The selected illustrated concept remains the stage artwork. Live questions, hanging scorecards, paper envelope answers, five shared miss markers, turn ribbon, and host controls align to it. All game screens use the same stage and fit a large display or landscape tablet.
