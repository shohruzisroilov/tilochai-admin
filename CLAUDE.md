# Tiloch (admin)

**Tiloch** loyihasining admin paneli. Loyiha, biznes, vazifalar va qarorlar markaziy repoda:
`../frontend/CLAUDE.md` va `../frontend/docs/`. Backend API: `../backend/CLAUDE.md`.

## Stack
React 18 + Vite + Tailwind + react-router-dom 7, react-hook-form + zod, react-quill-new (broadcast matni),
DOMPurify. Vercel'da, `main`ga push bo'lsa deploy.

## Buyruqlar
- `npm run dev` (port 5174, `/api` → `localhost:3001` proxy), `npm run typecheck`, `npm test`, `npm run build`.
- Prod build `VITE_API_URL` siz yiqiladi (`vite.config.ts`). Lokal tekshiruvda: `VITE_API_URL=https://ci.invalid npm run build`.
- `tsconfig`'da `noUnusedLocals` yoqilgan.

## Kod xaritasi
- `src/App.tsx` — layout, menyu (`TABS`), route'lar, login holati. Sahifalar `React.lazy` bilan.
- `src/api/adminApi.ts` — backend `/admin/*` chaqiruvlarining hammasi shu yerda (token header bilan).
- `src/pages/` — Dashboard (asosiy raqamlar), Growth (`/growth`: D1/D7/D30 retention, aktivatsiya, suhbat davomiyligi,
  Speaking Hour, ambassador havolalari `src_amb_<ism>` va manbalar voronkasi), Users (premium/ban), Sessions,
  Broadcast (Quill HTML → Telegram HTML), Reviews, Reports, Listings (e'lon moderatsiyasi), Settings (kunlik bepul limit, prime time).
- `src/components/ui/` — shadcn uslubidagi bo'laklar (button, card, badge, dialog, input, table).
- `src/lib/` — `utils.ts` (`cn`), `sentry.ts`.
- `tests/` — `tsx --test`.

## Qoidalar
- Uchala repoda faqat `main` branch. Typecheck, test, build o'tgach push.
- Narx yoki to'lovga oid o'zgarish (Premium yoqish oqimi) — avval egasidan so'ra.

## Vositalar
- Skilllar (`.claude/skills/`): `tekshir`, `admin-sahifa`, `vercel-react-best-practices`, `caveman`.
- Plugin'lar (`.claude/settings.json`): superpowers, typescript-lsp, security-guidance, context7.
  Ro'yxat va sabablari: `../frontend/docs/vositalar.md`.
