# Going There - MP3 player

An interactive 3D MP3 player for the Bogmudd *Going There* album listening party (kolo community space, Paris 20e, Sat. 19 December 2026, 18h - 22h).

Everything is controlled from the wheel: ►II turns it on, opens things and plays; hold ►II to switch it off.

## Files

- `index.html` - the whole site (3D player, screens, game, audio)
- `count-dooku.mp3` - played by "Listen on this device", bit-crushed live in the browser
- `game-track.mp3` - the game music
- `grain.png` - film grain overlay

All four files need to sit in the same folder. Links, ticket URL and screen text are at the top of the script in `index.html`, under "content: paste the links here".

## Running locally

Serve the folder with any static server (opening `index.html` straight from disk blocks the audio files), e.g.:

```
python3 -m http.server
```
