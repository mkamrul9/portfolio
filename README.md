# Kamrul Islam — Portfolio

A responsive portfolio built with Next.js 16, React 19, TypeScript, and Tailwind CSS v4.

## Run locally

```sh
npm install
npm run dev
```

The homepage, six project detail pages, blog index, and two MDX posts share one visual system. The homepage is server-rendered; navigation, theme selection, and email-copy feedback are small client components. Bricolage Grotesque and DM Sans are bundled locally with their SIL Open Font Licenses.

The theme follows the system preference until a visitor chooses light or dark. That choice is saved locally and applied before the next page paints. Both modes support the same content and controls.

## Verify

```sh
npm test -- --runInBand
npm run build
```

On environments where Turbopack cannot spawn workers, use `npm run dev -- --webpack` or `npm run build -- --webpack`.

## Content and images

- `src/data/projects.ts`: descriptions, engineering context, project links, and image provenance.
- `src/components/ProjectVisual.tsx`: distinct product compositions combining real captures, explanatory graphics, and the source-based native app preview.
- `src/components/LessonsLearned.tsx`: six project-specific engineering lessons.
- `src/lib/theme.ts` and `src/components/ThemeToggle.tsx`: theme initialization and persistent controls.
- `src/app/globals.css`: shared design and responsive layouts.
- `public/projects/`: real project captures.

Funding Panda, SkillBridge, and KanbanSync use screenshots from their public demo accounts. Kidraw uses its live product presentation; its workspace requires OAuth and does not offer a public demo login. StreamShare uses the actual interface from its published npm package, run locally for capture. ScoopCast uses a clearly labeled interface preview based on its original Studio source and theme, rather than presenting a reconstruction as a device screenshot.

The five web-project compositions include three dark captures (Funding Panda, Kidraw, KanbanSync) and two light captures (SkillBridge, StreamShare). Each composition illustrates the product's purpose. CSS framing and cropping preserve the source UI. Refresh captures with new filenames to avoid stale optimized-image caches.

## Contact

Contact actions use direct email and an email-copy control, with LinkedIn available in the footer. Phone and WhatsApp links are omitted. The copy action confirms success or gives an accessible fallback when clipboard access is unavailable. There is no unconfigured form backend.

The previous deployed portfolio is at https://portfolio-tau-ten-7qs60ajfcs.vercel.app/ . Local changes need deployment through the existing Vercel workflow.
