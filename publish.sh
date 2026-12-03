#!/bin/sh
# Publish the committed dist/ on main to GitHub Pages (branch gh-pages).
# Usage: sh publish.sh      (run from the repository root, after committing)
set -e
git push origin main
tree=$(git rev-parse main:dist)
commit=$(echo "Publish $(git rev-parse --short main)" | git commit-tree "$tree")
git push -f origin "$commit:refs/heads/gh-pages"
echo "Published main@$(git rev-parse --short main) -> https://zitongj32806.github.io/zitongportfolio/ (live in 1-2 minutes)"
