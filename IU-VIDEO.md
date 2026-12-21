# Run or Build: trailer plan for IU Arena

A 26-second trailer, 16:9, 1280×720, 30 frames per second, MP4 (H.264 video, stereo AAC sound).
Every frame comes from the game itself: the demo mode in `js/demo.js` plays real scenes with the game's
own engine (the cave, the player, the monster, building, mining, lights and particles) on a fixed cave
and fixed random numbers, so two recordings come out the same. There are no menus, no HUD, no chat and no
names in the frames.

The demo is not on the game's menu. It turns on only when `globalThis.IUArenaRecording === true` is set
before the game starts (IU Arena does this when it records). With the demo on, nothing goes online,
nothing is saved, and no time or reward is kept.

Music: 120 BPM, so one beat = 0.5 s = 15 frames. The scenes are cut on beats, and each act starts on a
new musical phrase.

## Scenes

| # | Time | Frames | Act | What you see | What the player does | What happens | Camera | Music |
|---|------|--------|-----|--------------|----------------------|--------------|--------|-------|
| 1 `smash-in` | 0.0–2.0 s | 0–59 | 0 hook | A torch-lit tunnel. A wooden barricade on the left, the monster's red eyes behind it. | Stands still, then turns and sprints right (just before beat 2). | The monster reaches the barricade on beat 1 and breaks through it just after beat 2. | Wide, following the player; the monster stays at the left edge. | A hit on beat 2 as the wood gives way; the beat kicks in. |
| 2 `dig` | 2.0–6.0 s | 60–179 | 1 rule | A dead end of stone with copper and amber ore, a lantern behind. | Holds MINE and pushes forward. | The copper pickaxe chips through stone and ore; chips and dust fly. | Following the player, the rock face in the middle of the frame. | Short hits on beats 1, 3, 5 and 7. |
| 3 `build` | 6.0–10.0 s | 180–299 | 1 rule | The same kind of tunnel, open to the left. | Taps three times, then picks stone and a lantern. | A barricade goes up across the tunnel, one piece per beat (beats 1, 2, 3), then a stone wall (beat 5) and a lantern (beat 6.5). | Fixed on the player, the new walls in front. | A block sound on beats 1, 2, 3 and 5. |
| 4 `chase` | 10.0–14.0 s | 300–419 | 2 complication | A long, dark tunnel; the monster's red eyes behind the player. | Sprints right, then slows to a walk on beat 6. | The monster hunts the player; the player outruns it and its eyes fall back into the dark. | Following the player. | New phrase: faster strings; a skid on beat 6. |
| 5 `amber-wall` | 14.0–18.0 s | 420–539 | 2 complication | The player by a campfire behind a wooden barricade; the monster on the other side. | Waits, then taps fast: amber walls in the gap. | The monster breaks the middle of the barricade (beat 2–3); amber walls go up (beats 2.5–4); it smashes through the middle amber on beat 4 and the resin holds it fast to the end of the scene. | Fixed: the player on the right, the monster on the left, both in frame to the end. | A hit on beat 2, a block on beat 3, a hit on beat 4, then a held note while it is stuck. |
| 6 `ladder-drops` | 18.0–24.0 s | 540–719 | 3 result | The tunnel again; the monster somewhere behind. | Waits a beat, then sprints for the light and stops at the ladder (about beat 7). | Day 7: the rescue ladder drops with a rumble (beat 0) and a shaft of daylight falls on it. From beat 10 the monster comes out of the dark behind the player. | Following the player to the ladder; at the end the player and the monster are both in frame. | New phrase: a ring on beat 0, the full theme from beat 2, rising to beat 8. |
| 7 `climb-out` | 24.0–26.0 s | 720–779 | 3 result | The ladder in daylight. | Holds USE to climb. | The climb ring fills (beats 0–3), the player climbs out and the screen fills with daylight. | Fixed on the ladder. | A lift on beat 1, the final chord on beat 3. |

## Prompt for editing the trailer from the recording

> Edit a 26-second gameplay trailer for "Run or Build", a 2D top-down cave survival horror game, from the
> recorded frames (`f0000.png` to `f0779.png`, 30 fps, 1280×720) and the music track (120 BPM).
> Keep the frames in order and keep every cut exactly where the scenes change: 0:00, 0:02, 0:06, 0:10,
> 0:14, 0:18, 0:24, ending at 0:26. Use hard cuts on the beat, no zoom, no shake added, no flashing, no
> transitions longer than 2 frames. Do not add text over the action except, optionally, one short title
> card of the game name for the last half second over the daylight. Mix the music under the game sounds:
> lower it by about 6 dB on frames where something breaks (0:01, 0:15, 0:16) and at the ladder drop (0:18).
> Export MP4, H.264, 1280×720, 30 fps, stereo AAC 192 kbps, under 40 MiB.

## Prompt for the music track

> Write an original instrumental track for a 26-second horror game trailer, 120 BPM, 4/4, in D minor.
> 0:00–0:02: a heartbeat kick, a sudden hit at 0:01, then the beat drives on. 0:02–0:10: a low drone, a dry kick on
> every beat, metallic clicks like a pickaxe on rock, short block-like percussion hits at 0:06.5, 0:07,
> 0:07.5 and 0:08.5. 0:10–0:18: a new phrase: tremolo low strings rising, a faster pulse, tension building;
> a hit at 0:15, a bigger one at 0:16, then a held, unresolved note to 0:18. 0:18–0:24: a new phrase: a bell-like ring
> on the first beat, then the full theme with warm strings slowly turning from minor to major. 0:24–0:26:
> a lift, then one bright, warm D major chord on the last strong beat that rings out. No vocals, no samples
> of existing songs, leave room in the mids for game sounds, and do not loop one short phrase.

## Recording the demo and making the video on your own computer

1. Build the Arena files: `node tools/build-arena.js`.
2. Record every frame: `node tests/demo.test.js --frames recording/frames`
   (this also checks the demo: the plan, opaque 1280×720 frames, two identical runs, nothing saved).
   For a quick look at each scene instead: `node tests/demo.test.js --stills recording/stills`.
3. Make the music from the prompt above (or record your own), save it as `recording/music.wav`.
4. Join them with ffmpeg:
   `ffmpeg -framerate 30 -i recording/frames/f%04d.png -i recording/music.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 192k -ac 2 -shortest recording/trailer.mp4`
5. The demo frames have no sound of their own. For game sounds, play the game normally and record the
   sounds you want (the monster, a wall breaking, the ladder), and place them on the beats above.

`recording/` is not committed: do not commit videos, music files or test recordings.

## Filming it yourself: author on camera, or faceless

- **Faceless (recommended):** only the game on screen, no face and no voice. Add subtitles if you want to
  explain something, for example "Dig. Build. Run." or "Hold on until day 7." This needs no permission
  from anyone.
- **You on camera or your voice:** you can film yourself playing, or talk over a play-through (a tip, how
  you made the game, or a walkthrough, up to 3 minutes, with subtitles). After IU checks the video, IU
  asks a parent through the parent's account for permission: either for this one video, or for 12
  months of videos of you in IU Arena. Nobody else may be in the picture or heard. Do not use a made-up
  or generated face or voice.
- Never show your name, school, address, contacts or chats, and no ads or other people's music.
- Nothing is posted automatically: you upload the finished file yourself, and IU decides.
