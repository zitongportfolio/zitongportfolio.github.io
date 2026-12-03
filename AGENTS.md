# Zitong Jiang portfolio: rules for anyone editing (Claude, Codex, Zitong)

The site is the static folder `dist/` (index.html with the content JSON, js/app.js, css/site.css, media/).
GitHub is the single source of truth: https://github.com/zitongj32806/zitongportfolio

## Every edit
1. `git pull` first, so you never overwrite someone else's change.
2. Change only what was asked. Keep the media file names; add new media rather than replacing them.
3. Test locally (`python3 -m http.server -d dist`), including the dress rotation on the home page.
4. Commit with a clear message, then `git push` to `main`.
5. A push that changes `dist/` publishes automatically (GitHub Actions → `gh-pages` → GitHub Pages) within 1–2 minutes:
   https://zitongj32806.github.io/zitongportfolio/
6. Publish only when Zitong asks for it. Otherwise work on a branch and push that branch.

## Rollback
`git revert <commit>` then `git push` (never force-push `main`). Every version is in the history.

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
