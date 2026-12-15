# Christmas Feud

Six games share a single stage. Each game has three main rounds and five questions for its written finale. The first three adapt the supplied PowerPoints and preserve their original answers and scores. Original question sets © 2013 Not Just for Elementary.

| Game | Theme | Teacher key | Team sheet |
| --- | --- | --- | --- |
| 1. Christmas Feud | Holiday favorites | 1–2 | 1 |
| 2. Christmas Feud 2 | Animals, cartoons and gifts | 3–4 | 2 |
| 3. Christmas Songs Feud | Songs and lyrics | 5–6 | 3 |
| 4. Snow Day Feud | Outdoor fun, family games and pizza | 7–8 | 4 |
| 5. Christmas Kitchen | Cookies, holiday dinner and pie | 9–10 | 5 |
| 6. North Pole Party | Santa, hidden presents and the elves’ band | 11–12 | 6 |

### How the new games are scored

Games 4–6 adapt published U.S. survey results into classroom questions. Respondents answered the original polls. The games use selected categories, sometimes with simpler names or a holiday setting. Some polls allowed several choices or measured how often a food won a head-to-head comparison.

Each board divides **100 game points** among the selected answers. For each answer, the target is 100 times its percentage divided by the sum of the percentages on that board. Whole-point rounding preserves order, equal percentages share a score, and the board totals exactly 100. The teacher keys show the original measures, links and game points. No live polling is required.

## Classroom play

Choose a game, enter two names, and choose which team starts. The banner names the active team. The teacher chooses which student speaks. A correct answer earns its printed points and another guess. A top answer plays a special fanfare. Press **× Wrong answer** to play the buzzer, add one shared miss, and pass the turn.

After **five shared misses**, any remaining envelopes open without earning points. The round also ends when all answers are found. Starting teams alternate by round. Each opened answer names its team or says **Not scored**. Tap a scorecard to change the turn manually.

- **10-second thinking timer** is optional. Tap the ornament to start, pause, or resume. The bell at zero is only a cue. The teacher decides when to record a miss. Each guess resets the ornament.
- **Teacher panel + audience window** opens two windows on the same computer. Use an extended display and move the audience window to the projector. The teacher window shows the answers and their values. Tap a match to open it for the class. **Hide answers** covers the key. Closing the audience window also covers the key.
- For one shared screen, leave the panel off. Reveal numbered envelopes using the printed key and freeze the projector before entering the final responses.
- **+ / − Points** beside either scorecard supports quick adjustments or a custom amount. Teacher controls can set an exact total. **Undo** restores the previous game action, including a fifth miss, a reveal, or a manual correction.

## Written finale

1. Give each team one sheet and one writer. All five questions appear immediately in **Listen first**. Tap a question to highlight it on both screens as you read. Tap it again to clear the highlight. Take as long as you need.
2. Press **Start Timer** to begin writing. Both teams have **90 seconds** by default. Pause and Resume control the clock and background music together. Reset Timer returns to reading. Adjust the time in setup or Teacher Menu.
3. Collect the sheets and choose **Score answers**. Select a matching response or **No match · 0**. The pencil lets you add the team's exact wording while using the printed point value. Both teams can earn the same answer. **Mark rest 0** fills only blanks.
4. Choose **Begin reveals**. If you froze the projector, resume it now. Each press of **Reveal** plays a drumroll and shows one pair of answers. Only that pair's points are added to the hanging scorecards. **Cancel** interrupts the drumroll. **Undo** reseals the pair. **Edit sheets** allows scoring corrections.
5. Choose **Show winner** for the curtain call, trophy and applause. **Score details** shows the main rounds, final points and any manual adjustments.

### Writing music

*Snow on the Keys* pairs **Deck the Halls** in swing time with **We Wish You a Merry Christmas** as a jazz waltz. The 96 bpm arrangement lasts exactly 90 seconds. Piano and double bass use sampled instruments, with softly synthesized wire brushes. Only the teacher window plays audio. The music switch and slider on the right affect writing music independently of the other sounds. The starting level is 40% of the game's master volume.

Shorter timers use the closing section of the same performance. The 120-second option reprises twelve bars. Web Audio schedules the final chord against the timer deadline. If the track loads late, it joins in progress. Opening the scoring sheets stops the music.

- [Listen to the recorded arrangement](dist/assets/Snow-on-the-Keys.mp3)
- [Print the one-page lead sheet](dist/assets/Snow-on-the-Keys.pdf) or open **Writing music · lead sheet** in Teacher Menu.

The published files are ready to use. To reproduce the recording, run `python -B scripts/winter_trio.py` with NumPy, SciPy, pyFluidSynth, TimGM6mb and FFmpeg. To engrave the score from the same note data, run `python -B scripts/make-trio-chart.py` with Verovio, CairoSVG, PyMuPDF, ReportLab and DejaVu Sans Bold.

## Saved games and editing

Current progress, undo history, settings, and edited question packs are stored in localStorage, specific to the browser and website address. The Sites and GitHub versions have identical game files, but saved sessions do not transfer between their addresses. Version-one and version-two saves migrate with existing points, manual adjustments and final answers. Previous unbanked answers receive no retroactive points. The previous saved session remains as a backup.

Game snapshots preserve their question set, so edits apply only to new games. The editor can create or duplicate packs, add questions and answers, modify points, restore originals, and import/export validated JSON backups. No student accounts or personal roster data are collected.

Audience sync uses BroadcastChannel with a storage-event fallback. It is intended for a second display attached to the same computer and browser profile. Teacher keys and scoring controls stay on the host screen. Future written responses and final selections are omitted from audience updates until their turn. These are presentation controls for a classroom computer. The game files include the original question sets and answers. Cross-device remote control is not supported.

## Printable materials

Both classroom PDFs are in Teacher Menu alongside the lead sheet.

- `dist/assets/Christmas-Feud-All-Answer-Keys.pdf` is a twelve-page teacher key for all six games, including points and accepted equivalents.
- `dist/assets/Christmas-Feud-Final-Answer-Sheets.pdf` has six pages, one per game, with two identical half-page team sheets. Print the selected page and cut across the center. No answers or point values are printed on student sheets.

Custom browser edits do not change these PDFs. Regenerate both from `dist/data.js` and `dist/games.js` with `python scripts/make-answer-keys.py` (ReportLab and pypdf required).

## Development and validation

Buildless ES modules live in `dist/`. All assets are local. Serve that directory over HTTP. Opening index.html as a file may block module loading. `.openai/hosting.json` declares the static output and Site identity.

Run `npm test` and check the JavaScript modules with `node --check`. The tests cover the supplied questions and point values, the new survey calculations and print links, main-round rules, saved games, corrections, both timers, audience privacy, staged scoring, and migration.

The original PowerPoint audio was converted to MP3 for browser playback. The new orchestral cues are rendered by `scripts/theater-music.py` with NumPy, FluidSynth, TimGM6mb and FFmpeg. Set `FEUD_SOUNDFONT` to use a different General MIDI bank. Rendering is optional. The game includes the audio files. The teacher window plays sound after a user action to avoid echoes. Wrong-answer audio has a Web Audio buzzer fallback, and Teacher controls include Test buzzer. Muted and zero-volume states show a message when the host tries the buzzer. Reduced-motion preferences suppress decorative animations.

## Papercut holiday theater

The original stage illustration stays in place. Curtains frame each game, warm lights twinkle along the top, and paper snow falls at the edges. Envelopes open, points fly to the team that earned them, and scorecards flip. The finale uses an illustrated trophy, cut-paper confetti and a victory theme.
