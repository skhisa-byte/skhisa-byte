# Maintaining this profile

This repo is named after the GitHub account (`skhisa-byte/skhisa-byte`), so GitHub shows `README.md` on the profile page.

| To change | Do this |
|---|---|
| Banner text or colours | Edit `TEXT` / `THEMES` in `scripts/build-banner.mjs`, run `node scripts/build-banner.mjs`, commit `assets/` |
| About, research table, links | Edit `README.md` directly |
| Publications | Nothing. Add the paper to `src/data/papers.bib` in the site repo and deploy. The site publishes `https://shreyakhisa.site/papers.json`, and the **Refresh publications** workflow rewrites the block between the `PUBLICATIONS` markers every Monday |
| Refresh publications now | Actions tab → *Refresh publications* → *Run workflow*, or locally `node scripts/build-readme.mjs` |
| Number of papers shown | `--limit` in `.github/workflows/refresh.yml` (default 6) |

Needs Node 22+. No dependencies.
