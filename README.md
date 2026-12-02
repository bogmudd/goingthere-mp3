# Going There - MP3 player

An interactive 3D MP3 player for the Bogmudd *Going There* album listening party (kolo community space, Paris 20e, Sat. 19 December 2026, 18h - 22h).

Everything is controlled from the wheel: ►II turns it on, opens things and plays; hold ►II to switch it off.

## Files

- `index.html` - the whole site (3D player, screens, game, audio, leaderboard)
- `api/scores.js` - Vercel serverless function for the game's world top 10
- `supabase/schema.sql` - the database table for the leaderboard
- `count-dooku.mp3` - played by "Listen on this device", bit-crushed live in the browser
- `game-track.mp3` - the game music
- `grain.png` - film grain overlay

Links, ticket URL and screen text are at the top of the script in `index.html`, under "content: paste the links here".

## Leaderboard (Supabase + Vercel)

The browser never talks to Supabase directly. It calls `/api/scores` on Vercel, and that function uses the Supabase secret key, which only lives in Vercel's environment variables. The `scores` table has row level security on with no policies, so the public can't read or write it any other way.

### Setup, once

1. **Create the database from Vercel.** In the Vercel dashboard, open this project, go to **Storage**, choose **Create Database**, pick **Supabase**, choose the free plan and a region near Paris, then connect it to this project for all environments. This creates the Supabase project and adds `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (plus a few others) to the project's environment variables.
2. **Create the table.** From the new database's page in Vercel, click **Open in Supabase**, go to **SQL Editor**, paste the contents of `supabase/schema.sql` and press **Run**.
3. **Check the keys.** In Vercel, open **Settings → Environment Variables** and confirm that `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are there. (`SUPABASE_SERVICE_ROLE_KEY` also works if that's what you have.)
4. **Redeploy.** Environment variables only reach new deployments: go to **Deployments**, open the menu on the latest one and choose **Redeploy**.
5. **Test.** Visit `https://<your-site>/api/scores`. You should see `{"top":[]}`. The game start screen shows no top 3 until this works.

If you'd rather make the Supabase project yourself at supabase.com, add the two variables by hand in Vercel: `SUPABASE_URL` (Project Settings → Data API) and `SUPABASE_SECRET_KEY` (Project Settings → API Keys → Secret keys, starts with `sb_secret_`). Mark the secret one as Sensitive, then do steps 2, 4 and 5.

### How the game uses it

When a game ends with a score that makes the top 10, the screen asks for 3 initials: M / VOL scroll A-Z then 0-9, ◄◄ ►► move between the slots and the ENTER button, ►II goes to the next slot and submits on ENTER. The board refreshes every minute.

The server rejects initials that aren't 3 letters or numbers, scores above 9999, and scores faster than the game can produce (one bar every ~1.4 s). It's a browser game, so a determined cheater could still fake a request; if that happens, delete the row in Supabase's Table Editor.

## Running locally

Serve the folder with any static server (opening `index.html` straight from disk blocks the audio files), e.g. `python3 -m http.server`. The leaderboard needs the Vercel function, so run `vercel dev` instead if you want it locally.


## Stats dashboard

`stats.html` (open `https://<your-site>/stats.html`) shows visits, songs played, games opened, clicks on DICE / Maps / Spotify / Bandcamp / SoundCloud / Apple Music, info pages opened, devices and countries. It counts anonymously: no cookies, no IP addresses stored.

1. Supabase > SQL Editor: run the three statements in `supabase/events.sql`, **one at a time**.
2. Vercel > Settings > Environment Variables: add `STATS_PASSWORD` (any password you pick) for all environments.
3. Redeploy. Then open `/stats.html` and type the password.

Data starts counting from the first deploy that includes this. For raw rows, use Supabase > Table Editor > `events`.
