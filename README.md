# Mr. Drew’s Music Arcade

[Open the arcade](https://musicaldrewby.github.io/music_teacher/) · [Simple app directory](https://musicaldrewby.github.io/music_teacher/directory.html)

Created by Drew Wichman. The arcade lists 23 apps. The repository includes copies of 22 of them, along with their code, artwork, music and other assets.

| App | Website | Folder under `apps/` |
| --- | --- | --- |
| Guess the Build! • Holiday Edition | [Play on GitHub Pages](https://musicaldrewby.github.io/music_teacher/apps/guess-the-build/) · [Original Site](https://brick-mystery-holiday.musicaldrewby.chatgpt.site/) | `guess-the-build` |
| The Grand Musical Parade | [Open public game](https://grand-musical-parade.musicaldrewby.chatgpt.site/) | Hosted on Sites |
| Mallet & Measure — Free Classroom Edition | [Open app](https://mallet-measure-free.musicaldrewby.chatgpt.site) | `mallet-measure-free` |
| Mr. Drew’s Autoharp | [Open app](https://mr-drews-autoharp.musicaldrewby.chatgpt.site) | `mr-drews-autoharp` |
| Poison Rhythm | [Open app](https://poison-rhythm.musicaldrewby.chatgpt.site) | `poison-rhythm` |
| Orbit — Polyrhythm Studio | [Open app](https://orbit-polyrhythm-studio.musicaldrewby.chatgpt.site) | `orbit-polyrhythm-studio` |
| Mr. Drew's Uke Strum | [Open app](https://drew-uke-strum.musicaldrewby.chatgpt.site) | `drew-uke-strum` |
| Mr. Drew's Pocket Orff | [Open app](https://pocket-orff.musicaldrewby.chatgpt.site) | `pocket-orff` |
| Interactive Xylophone | [Open app](https://interactive-xylophone.musicaldrewby.chatgpt.site) | `interactive-xylophone` |
| Mr. Drew's Animated Vocal Explorations | [Open app](https://mr-drew-vocal-explorations.musicaldrewby.chatgpt.site) | `mr-drew-vocal-explorations` |
| Boomwhacker Play-Along — Teacher Edition | [Open app](https://drews-boomwhacker-creator.musicaldrewby.chatgpt.site) | `drews-boomwhacker-creator` |
| Mr. Drew's Rhythm Builder | [Open app](https://mr-drews-rhythm-builder.musicaldrewby.chatgpt.site) | `mr-drews-rhythm-builder` |
| Movement Stoplight | [Open app](https://drews-movement-stoplight.musicaldrewby.chatgpt.site) | `drews-movement-stoplight` |
| Sneaky Cat | [Open app](https://sneaky-cat.musicaldrewby.chatgpt.site) | `sneaky-cat` |
| Mr. Drew’s Name That Tune! | [Open app](https://mr-drews-name-that-tune.musicaldrewby.chatgpt.site) | `mr-drews-name-that-tune` |
| Four in a Row | [Open app](https://classroom-connect-four.musicaldrewby.chatgpt.site) | `classroom-connect-four` |
| Mr. Drew's Name That Note Challenge | [Open app](https://mr-drews-name-that-note.musicaldrewby.chatgpt.site) | `mr-drews-name-that-note` |
| Soundroom | [Open app](https://soundroom.musicaldrewby.chatgpt.site) | `soundroom` |
| Mr. Drew’s Music Lab · VR | [Open app](https://drews-music-lab-vr.musicaldrewby.chatgpt.site) | `drews-music-lab-vr` |
| Round Helper | [Open app](https://round-helper.musicaldrewby.chatgpt.site) | `round-helper` |
| Mr. Drew's Production Media Player | [Open app](https://mr-drews-production-media-player.musicaldrewby.chatgpt.site) | `mr-drews-production-media-player` |
| Resonant Valley | [Live game](https://resonant-valley.musicaldrewby.chatgpt.site) · [GitHub edition](https://musicaldrewby.github.io/music_teacher/apps/resonant-valley/) | `resonant-valley` |
| From Tips to Tours | [Open app](https://from-tips-to-tours.musicaldrewby.chatgpt.site) | `from-tips-to-tours` |

## Hosting

The arcade and simple directory open each live game or app. Resonant Valley also has a direct GitHub edition link in its cabinet details and directory entry. The Guess the Build! cabinet opens the GitHub Pages copy. For apps that link to Sites, publish updates there to keep those links current. The GitHub copies under `apps/` are retained separately and do not automatically synchronize with Sites.

The existing `main` branch and GitHub Pages publishing location are retained. The arcade is at the repository root; each app has its own folder under `apps/`. `.nojekyll` makes these static files publish unchanged. No ChatGPT sign-in is needed for the public apps.

Most apps run entirely as static websites. **Music Lab VR’s shared Listening Room still uses its existing server and database** at `drews-music-lab-vr.musicaldrewby.chatgpt.site`. Its complete browser and server code are included here; GitHub Pages cannot run that database server. Private song saving and file export/import stay on the visitor’s device. Owner moderation continues through the original Music Lab website. The server accepts the GitHub website as a client, with the original validation, rate limits, publisher deletion tokens, and owner access restrictions.

## Existing saved work

Browser storage belongs to a website address. Songs, arrangements, favorites, uploaded audio, and game progress previously saved in a ChatGPT Site do not automatically appear at its new GitHub address. Use each app’s export/import controls to transfer supported projects. The original sites are retained so existing saved work remains accessible. No visitor database contents or private songs are copied into this public repository.

## Source and assets

`apps/` contains the runnable applications. `source/<app>/` preserves the accompanying original source modules, build scripts, tests, documentation, artwork and music source files outside each original `dist` folder. To reconstruct an original working project, copy that source folder into a new directory, then copy `apps/<app>/` into its `dist/` folder. `source/arcade/` contains the arcade’s companion source material; its runtime files are at the repository root. The Resonant Valley folder contains its editable browser modules and bundled audio engine. Its online song exchange is paused. Original Git history remains in Sites, and original source commit IDs are recorded in `migration/apps.json`.

Fonts and browser libraries formerly loaded from CDNs are bundled locally. Their source URLs and checksums are recorded in `migration/font-sources.json`; existing bundled licenses and asset credits are retained. Links to YouTube, teaching references, Teachers Pay Teachers, and Buy Me a Coffee remain external destinations.

## Migration record

`migration/assets.json` records the source URL and SHA-256 hashes for every app file, plus the reviewed path/link adjustments. `migration/import_assets.py` imports that exact snapshot and refuses content drift. The one-time import workflow runs only on `migration/complete-arcade-2026-10-25`; it does not continuously synchronize or overwrite future changes on `main`.

The previous homepage is preserved in branch `backup/arcade-before-app-migration-2026-10-25`.


## Guess the Build! • Holiday Edition

[Play Guess the Build!](https://musicaldrewby.github.io/music_teacher/apps/guess-the-build/) from the first cabinet in All Apps or Games. A red brick sits between the joystick and buttons. The cabinet pairs a brick Christmas tree with a blue dreidel. Its screen shows the game’s snowman against the winter village.

Students call out guesses as ten 3D models take shape. Press **Finish build** for a quick reveal. Each model leads to a sing-along with timed lyrics or a listening selection with a short introduction that stays open while the music plays.

Each model has its own celebration. Choose **Mystery Colors** in **Game settings** to build in white and reveal the colors at the end. After a round, choose **Visit village** or press **V**. Tap any completed model to hear its music. After the tenth build, choose **Grand finale** to watch the village light up to a short medley of “I Have a Little Dreidel” and “Jingle Bells.”

Once you build the Christmas train, choose **Ride the train** on the finished build or in the village for a first-person trip around the track. Drag to look around and release to face forward. Use **Space** to pause or resume, **Whistle** to sound the engine, and **Village view** to get off. **R** switches between the ride and the village. The train’s music button still plays *Sleigh Ride*.

Choose **Play Dreidel** on the title screen. **Teams** starts with four teams and six rounds for 24 spins. Choose 2–6 teams, 1–30 rounds, and gold coins or chocolate gelt. Have a new student spin for each team every round. Choose **End game** to see results early. **Individual** supports 2–60 students with one spin each and optional first names. Names clear on exit.

The files in `apps/guess-the-build/` match the published project at commit `c60e5dd4d39f84f7536cfe2f812dd97f0cfdb543`. Music, fonts, scenes and sound effects load locally. The source modules, tests and build tools are in `source/guess-the-build/`.

## Grand Musical Parade cabinet

The front row and Games category feature a dedicated forest-green and brass cabinet with paper-theatre animal artwork. Its live HTML marquee and game-board screen link directly to the public game. The catalog, search, favorites, detail dialog and simple directory share that destination. The artwork is generated for this project; the screen reuses the game’s existing illustrated board. The game itself remains hosted on its public Site.

## Christmas Feud mirror

[Play Christmas Feud on GitHub Pages](https://musicaldrewby.github.io/music_teacher/apps/christmas-feud/) · [Print all six answer keys](https://musicaldrewby.github.io/music_teacher/apps/christmas-feud/assets/Christmas-Feud-All-Answer-Keys.pdf) · [Print final-round team sheets](https://musicaldrewby.github.io/music_teacher/apps/christmas-feud/assets/Christmas-Feud-Final-Answer-Sheets.pdf)

The three original games now share the paper-cut holiday theater with **Snow Day Feud**, **Christmas Kitchen** and **North Pole Party**. Each of the six games has three rounds and a five-question written final. Games 4–6 adapt published polls and split 100 game points per question, keeping ties equal. The keys include the source percentages and links. For only the new games, print key pages 7–12 and team sheets 4–6.

Open **Teacher panel + audience window** on an extended display to score from a private key. The projected board shows envelopes, a turn banner and the current round. Correct guesses earn the printed points and another guess. A miss switches teams, and five shared misses reveal the rest without scoring. The optional 10-second ornament chimes without adding a miss.

Read all five questions aloud before starting the final-round timer. Tap any question to highlight it on both screens. **Start Timer** begins the 90-second writing period and plays [Snow on the Keys](https://musicaldrewby.github.io/music_teacher/apps/christmas-feud/assets/Snow-on-the-Keys.mp3), a jazz arrangement of two traditional Christmas melodies. Pause, resume and reset move the music with the timer. The teacher window has a separate music switch and volume slider. [Print the lead sheet](https://musicaldrewby.github.io/music_teacher/apps/christmas-feud/assets/Snow-on-the-Keys.pdf).

Score both sheets privately, then reveal one pair of answers at a time with a drumroll. Both teams can earn the same answer. The game includes a trophy ceremony, orchestral cues, a test buzzer, Undo, manual point adjustments, printable teacher keys and team sheets.

Runtime files in `apps/christmas-feud/` mirror the Sites source commit `77e36664a78fd60ad7491238985822701f71c976` byte for byte. Companion source is in `source/christmas-feud/`. Browser-saved game progress is separate for the two website addresses.
