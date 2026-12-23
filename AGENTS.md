# Working on RangManch

- Everything is in `apps/web`. Read `apps/web/README.md` first.
- Audio stays on the visitor's device. Do not add uploads, a backend or a login without the owner asking.
- Keep the bold cream and pink look, and keep it simple: add a file, hear it, download it.
- Do not promise "studio quality" in page copy. Say what the tool does.
- Never commit keys, tokens or `.env` files. This repository is public.
- Use strict TypeScript, support 375px wide phones and reduced motion, and show clear loading and error states.
- Before pushing, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run test:e2e` in `apps/web`.
- Merging to `main` publishes the live site.
