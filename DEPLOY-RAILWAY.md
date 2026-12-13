# Deploying to Railway

One Railway service runs everything: the Express API also serves the built React app.

## 1. Put the code on GitHub
```bash
git init
git add .
git commit -m "Student Management Portal"
```
Before pushing, run `git status` and confirm `.env` is NOT listed (it is in .gitignore).
Create an empty repository on GitHub and push to it.

## 2. Create the Railway project
Railway dashboard > New Project > Deploy from GitHub repo > pick your repo.

## 3. Add variables (Service > Variables)
| Variable | Value |
|---|---|
| NODE_ENV | production |
| SUPABASE_URL | your project URL |
| SUPABASE_ANON_KEY | public key |
| SUPABASE_SERVICE_ROLE_KEY | secret key (server only) |
| SUPABASE_PASSPORT_BUCKET | passports |
| VITE_SUPABASE_URL | same project URL |
| VITE_SUPABASE_ANON_KEY | same public key |
| VITE_API_URL | /api |
| CLIENT_URL | your Railway domain, e.g. https://your-app.up.railway.app (set after step 4) |

Do not set PORT: Railway provides it. VITE_ variables are baked in at build time, so
redeploy after changing them.

## 4. Get a public address
Service > Settings > Networking > Generate Domain. Copy it into CLIENT_URL, then redeploy.

## 5. Verify
- `https://YOUR-DOMAIN/api/health` returns status ok
- `https://YOUR-DOMAIN/api/health/db` returns database ok
- Register a student, sign in, then sign in at `/admin/login`
- Run `API_URL=https://YOUR-DOMAIN/api npm run test:security`

Tip: use a separate Supabase project for production if you do not want test students in your live data.
Run `database/schema.sql` in that project and create its admin with the create-admin script.
