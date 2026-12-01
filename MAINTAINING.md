# Maintaining this profile

This repo is named after the GitHub account (`skhisa-byte/skhisa-byte`), so GitHub shows `README.md` on the profile page.

| To change | Do this |
|---|---|
| Banner text or colours | Edit `TEXT` / `THEMES` in `scripts/build-banner.mjs`, run `node scripts/build-banner.mjs`, commit `assets/` |
| About, research table, links | Edit `README.md` directly |
| Publications | Nothing. Add the paper to `src/data/papers.bib` in the site repo and deploy. The site publishes `https://shreyakhisa.site/papers.json`, and the **Refresh from site** workflow rewrites the block between the `PUBLICATIONS` markers daily |
| CV | Nothing. Replace the PDF in the site repo's `public/` (and `cv` in `src/site.config.ts` if the file name changes) and deploy. The workflow reads the CV link from `https://shreyakhisa.site/profile.json`, copies the PDF into `cv/` when its contents change, and updates the "CV · updated <month>" badge |
| Refresh now | Actions tab → *Refresh from site* → *Run workflow*, or locally `node scripts/build-readme.mjs` |
| Number of papers shown | `--limit` in `.github/workflows/refresh.yml` (default 6) |

Needs Node 22+. No dependencies.
