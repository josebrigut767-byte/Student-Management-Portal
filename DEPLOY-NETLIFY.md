# Deploying to Netlify

Netlify serves the React app and runs the Express API as a Netlify Function (`netlify/functions/api.js`).
Requests to `/api/*` are redirected to that function (see `netlify.toml`).

## 1. Push to GitHub
```bash
git init
git add .
git status        # .env must NOT be listed
git commit -m "Student Management Portal"
```
Create an empty repository on github.com, then run the two commands GitHub shows
(`git remote add origin ...` and `git push -u origin main`).

## 2. Create the Netlify site
Netlify > Add new site > Import an existing project > GitHub > choose the repo.
Build settings are read from `netlify.toml`, so leave them as they are.

## 3. Environment variables (Site configuration > Environment variables)
| Variable | Value |
|---|---|
| SUPABASE_URL | project URL |
| SUPABASE_ANON_KEY | public key |
| SUPABASE_SERVICE_ROLE_KEY | secret key (mark as secret) |
| SUPABASE_PASSPORT_BUCKET | passports |
| VITE_SUPABASE_URL | same project URL |
| VITE_SUPABASE_ANON_KEY | same public key |
| VITE_API_URL | /api |
| CLIENT_URL | your Netlify address, e.g. https://your-site.netlify.app (add after first deploy) |

VITE_ values are baked in at build time: after changing them, use Deploys > Trigger deploy.

## 3b. Check
- `https://YOUR-SITE/api/health` returns status ok
- `https://YOUR-SITE/api/health/db` returns database ok
- Register, sign in as student, sign in at /admin/login
- `API_URL=https://YOUR-SITE/api npm run test:security`

Limits: functions time out after about 10 seconds by default, request bodies are limited to about 6 MB
(passports are capped at 2 MB, so this is fine).
