#!/usr/bin/env bash
# Deploy sumitype. Pages receives ONLY public assets — never worker.js, wrangler.toml,
# archive/, dotfiles, or internal docs. (`.assetsignore` is NOT honored by
# `wrangler pages deploy .`, so we stage an allowlisted copy instead.)
set -e
cd "$(dirname "$0")"

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

cp *.html *.css *.js *.txt *.xml *.png "$STAGE"/ 2>/dev/null || true
rm -f "$STAGE/worker.js"                      # worker.js is the API, not a public asset
mkdir -p "$STAGE/en" "$STAGE/ko"
cp en/* "$STAGE/en/" 2>/dev/null || true
cp ko/* "$STAGE/ko/" 2>/dev/null || true

echo "Staged $(find "$STAGE" -type f | wc -l) public files"

# Frontend (Cloudflare Pages)
npx wrangler pages deploy "$STAGE" --project-name=my-website-sumitype-mbti --branch=main --commit-dirty=true

# Backend Worker (api.sumitype.com) — reads worker.js via wrangler.toml
npx wrangler deploy
