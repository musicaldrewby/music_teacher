# Christmas Feud

Interactive classroom adaptations of the supplied Christmas Feud, Christmas Feud 2, and Christmas Songs Feud PowerPoints. Original question sets © 2013 Not Just for Elementary. The three supplied games contain nine main rounds and fifteen Fast Money questions. Original point values are preserved; capitalization and a few equivalent answer labels are normalized for readability.

## Play

Choose a game and enter two team names. During the face-off, reveal matching answers or use Wrong answer to play the buzzer and red X without counting a team strike. Give the winning team control by clicking its score panel. Three strikes open the opponent's steal. A correct steal adds its revealed answer to the visible pot; a missed steal keeps the pot with the original team. Awarded rounds are banked once. Answers revealed after banking add no points.

Both teams write answers to the Fast Money prompts during one shared countdown (30 seconds by default). Select the matching response or No match for each team and question. Both teams may receive points for the same answer. Final scores are derived from round awards, Fast Money selections, and explicit teacher corrections.

Teacher controls provide names, score corrections, timing, volume, an audience window, and round resets. Undo restores prior game state. Audience sync uses BroadcastChannel with storage-event fallback and is intended for a second display attached to the same computer and browser profile. Cross-device remote control is not supported.

## Saved games and editing

Current progress, undo history, settings, and edited question packs are stored in localStorage. They are specific to the browser and origin. Game snapshots preserve their question set, so edits apply only to new games. The editor can create or duplicate packs, add questions and answers, modify points, restore originals, and import/export validated JSON backups. No student accounts or personal roster data are collected.

## Development and checks

Buildless ES modules live in `dist/`. All assets are local. Serve that directory over HTTP; opening index.html as a file may block module loading. `.openai/hosting.json` declares the static output and Site identity.

- `node --test tests/engine.test.js`
- `node --check dist/app.js`

Browser QA covered main-round reveals and control, three strikes and a successful steal, fixed banked points, later rounds, Fast Money pause and reload, scoring both teams, final totals, audience synchronization, and saving a duplicated question pack across reloads.

The original PowerPoint audio was converted to MP3 for browser playback. Audio begins only after a user action. Wrong-answer audio has a Web Audio buzzer fallback, and Teacher controls include Test buzzer. Muted and zero-volume states show a clear message when the host tries the buzzer. Reduced-motion preferences suppress decorative animations.

## Paper-cut holiday theater

The selected illustrated concept is used as the stage artwork. Live questions, hanging scorecards, paper envelope answer reveals, strike markers, and host controls align to it. All game screens use the same stage; large display and landscape tablet layouts fit within one screen. Teacher Menu contains round navigation, sound controls, the answer key, and the audience display.

Teacher Menu also links to `dist/assets/Christmas-Feud-All-Answer-Keys.pdf`, a six-page printable key for all three original games (main rounds and Fast Money, including points and accepted equivalents). Custom browser edits do not change this original-game PDF. To regenerate it from `dist/data.js`, run `python scripts/make-answer-keys.py` with ReportLab and pypdf installed.
