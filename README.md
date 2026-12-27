# Kamrul Islam — Portfolio

A responsive portfolio built with Next.js 16, React 19, TypeScript, and Tailwind CSS v4.

## Run locally

```sh
npm install
npm run dev
```

The homepage tells the career story as one football move. Scrolling plays the match (rendered with three.js), and the visitor takes the final penalty. With reduced motion it shows one still per chapter; without WebGL the words sit on a plain pitch. The theme switch turns a day game into a night game.

After the match comes the commercial break: each project has its own advert on a turning billboard, built from pieces of the real product. The six case studies, the notes, and the writing desk share the same visual system. The homepage is server-rendered; navigation, theme selection, and email-copy feedback are small client components. Archivo is bundled with its SIL Open Font License; DM Sans is fetched from Google Fonts at build time and served from the site itself.

The theme follows the system preference until a visitor chooses light or dark. That choice is saved locally and applied before the next page paints. Both modes support the same content and controls.

## Verify

```sh
npm test -- --runInBand
npm run build
```

On environments where Turbopack cannot spawn workers, use `npm run dev -- --webpack` or `npm run build -- --webpack`.

## Content and images

- `src/data/projects.ts`: descriptions, engineering context, project links, and image provenance.
- `src/data/campaigns.ts`: slogans, colours, and picture pieces of the project adverts (pictures in `public/campaigns/`).
- `src/components/ads/`: the billboard and the adverts on it.
- `src/data/experience.ts`: roles and dates; the club shirts are in `public/clubs/`.
- `src/data/links.ts`: email, résumé, and profile links.
- `src/content/posts/`: one Markdown file per note.
- `src/components/match/MatchStory.tsx`: the words of each chapter.
- `src/components/match/tape.ts`: player, ball, and camera paths as pure functions of match time.
- `src/components/match/team.ts`: how everyone else on the pitch behaves.
- `src/components/match/stage.ts`, `player.ts`, `stadium.ts`: the 3D scene.
- `src/lib/theme.ts` and `src/components/ThemeToggle.tsx`: theme initialization and persistent controls.
- `src/app/globals.css`: shared design and responsive layouts.
- `public/projects/`: real project captures, shown in the case studies.

Funding Panda and KanbanSync use screenshots from their public demo accounts. Mystic’s come from its own documentation, with sample files. RepoChurn’s report is drawn as a terminal, with figures from Mystic’s git history. Kidraw uses its live product presentation; its workspace requires OAuth and does not offer a public demo login. StreamShare uses the actual interface from its published npm package, run locally for capture. ScoopCast uses a clearly labeled interface preview based on its original Studio source and theme, rather than presenting a reconstruction as a device screenshot.

## Writing a note

Open `/blog/write` on the site. It is not linked from anywhere and is hidden from search engines. The draft stays in the browser, with a live preview of the finished page. Publish opens GitHub with the file filled in; only someone who can write to this repository can commit it, and the site rebuilds itself when they do. No keys or logins are stored on the site.

## Contact

Contact actions use direct email and an email-copy control, with LinkedIn available in the footer. Phone and WhatsApp links are omitted. The copy action confirms success or gives an accessible fallback when clipboard access is unavailable. There is no unconfigured form backend.

The site is live at https://kamrulislam-swe.vercel.app/ . The first address, https://portfolio-tau-ten-7qs60ajfcs.vercel.app/ , still opens it. A push to `main` deploys to both. The address is set once, as `SITE` in `src/data/links.ts`.
