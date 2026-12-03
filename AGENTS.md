# Zitong Jiang portfolio: rules for anyone editing (Claude, Codex, Zitong)

The site is the static folder `dist/` (index.html with the content JSON, js/app.js, css/site.css, media/).
GitHub is the single source of truth: https://github.com/zitongportfolio/zitongportfolio.github.io

## Every edit
1. `git pull` first, so you never overwrite someone else's change.
2. Change only what was asked. Keep the media file names; add new media rather than replacing them.
3. Test locally (`python3 -m http.server -d dist`), including the dress rotation on the home page.
4. Commit with a clear message.
5. Publish only when Zitong asks for it: run `sh publish.sh` from the repository root. It pushes `main` and copies the
   committed `dist/` to the `gh-pages` branch; GitHub Pages is live 1–2 minutes later:
   https://zitongportfolio.github.io/
   (The GitHub Actions workflow in .github/workflows does the same on every push to `main` when Actions is running.)
   Work that is not ready to publish goes on a branch: `git push origin <branch>`.

## Rollback
`git revert <commit>` then `sh publish.sh` (never force-push `main`). Every version is in the history.

## Content facts (do not change without Zitong)
- Lace: only the black lace is from Solstiss.
- No live-model fitting photos in Construction.
- Do not describe Zitong as "a student".
- Favourite fabrics: silk satin and silk crepe de chine.
- Performance and busking appear only in the résumé.
- The résumé PDF contains her phone number: do not alter it.
- No AI-generated images unless Zitong approves (the AI lace layer on the home dress is approved).

## ChatGPT Sites
The older ChatGPT Sites address (zitongportfolio-site.companionablecanal3.chatgpt.site) is deployed by Codex from the same `dist/`.
If both addresses are kept, Codex republishes it after pulling from GitHub.
