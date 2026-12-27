# photobooth-bootey

**bootey photobooth (ហាងថតរូបខ្មែរ)**: a little photobooth in the browser. The home page prints a photo strip by itself, holds it up and turns it over to show a letter. Inside there are plain frames and Khmer ones.

## Run it

```bash
npm install
npm run build
npm start        # http://localhost:3000
```

Use `npm run dev` while editing.

Browsers only allow the camera on `http://localhost` or an `https://` address. Opening the site from another device by IP address (`http://192.168…`) will not get camera access.

## Change things

| What | Where |
| --- | --- |
| Name, date, place, stories, blessings | `src/content/event.ts` |
| Email, phone, location, social links (footer) | `contact` and `social` in `src/content/event.ts` |
| Khmer words | `src/content/km.ts` (the key is the exact English text; if you change the English, change the key too) |
| Sample photos on the home page | `public/me/` |
| Khmer motifs (shared by the room and the stickers) | `src/lib/motifs.ts` |
| Paintings and cut-out pictures | `public/art/` |
| Room illustrations | `src/components/room/art.tsx` |
| The ready-made frames | pictures in `public/frames` (see-through where photos go), with a light preview of the same name in `public/frames/small` (about 420 px high), names and window positions in `FRAME_LAYOUTS`, `MORE_LAYOUTS`, `THEME_LAYOUTS` and `KHMER_LAYOUTS` in `src/lib/layouts.ts` |
| The printing strip on the home page | `src/components/home/PrintHero.tsx`, photo in `public/me/strip-bootey.png`, words in `letter` in `src/content/event.ts` |
| Photo layouts | `src/lib/layouts.ts` |
| Templates, papers, borders | `src/lib/designs.ts` |
| Stickers | pictures in `public/stickers`, names and groups in `src/lib/stickers.ts` |
| Colours and fonts | `src/app/globals.css`, `src/app/layout.tsx` |

## The Bootey Diaries

| What | Where |
| --- | --- |
| Studio tales, Behind Bootey, Special Editions | `src/content/diary.ts` (the four tales themselves are `stories` in `src/content/event.ts`) |
| Pages and forms | `src/components/diary/`, look in `src/app/globals.css` under "The Bootey Diaries" |
| Who may see what | `src/lib/server/diary.ts` |
| Visitors' stories, letters, reviews and photos, and the frames and stickers added on the admin page | one database: `data/diary.sqlite` on your computer (not in git; `DIARY_DATA` moves it), Turso online. See `src/lib/server/db.ts` |

**Reading what visitors send:** open `/admin` and sign in with `ADMIN_PASSWORD` from `.env.local`. Stories somebody asked to publish wait there until you publish or decline them. Private ones are only counted. Reviews from the About page show straight away; you can take them down there. Only reviews with a link in them wait.

**Frames and stickers:** the same page has *Frames* and *Stickers and emoji*. Add a picture, tap its photo windows, give it a name. You can rename or hide everything, and edit or delete what you added. The ones that came with the site are in the code and can't be deleted there, only hidden.

**Where it is kept:** on your computer in `data/diary.sqlite`; online in the Turso database. They are separate: what you write on your computer doesn't appear online. Everything, pictures included, is in that one database, so that is what to back up.

**Putting it online with Vercel**

1. Import the GitHub repository in Vercel.
2. In the project: *Storage*, add **Turso** (Tokyo is closest to where `vercel.json` runs the site) and connect it. That adds `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. *Settings, Environment Variables*: add `ADMIN_PASSWORD` (at least 8 characters).
4. Deploy again, because variables only reach new deployments.

Vercel accepts at most 4.5 MB in one request, so the browser makes photos smaller before sending them.

**Or on a host with a disk:** the `Dockerfile` is ready. Attach a disk at `/data` and set `ADMIN_PASSWORD`; no Turso needed.

## Privacy

Prints saved to the gallery are kept in IndexedDB in the browser that took them and are never uploaded, so everyone using the same laptop and browser sees the same gallery.

Photos that somebody adds to a diary story or a letter are uploaded and stored in the site's database, without their location and camera details. Stories are private unless the writer asks to publish, and appear only after approval. Letters are never listed; anybody with the link can open them. Writers can delete both from the browser they used.
