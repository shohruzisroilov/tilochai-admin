---
name: admin-sahifa
description: Tiloch admin paneliga yangi sahifa, jadval, forma yoki backend chaqiruvi qo'shish yoki mavjudini o'zgartirish. src/pages, src/api/adminApi.ts yoki App.tsx menyusida ishlaganda, yoki "admin panel", "admin sahifa", "moderatsiya" so'ralganda ishlat.
---

# Admin sahifa

## Yangi sahifa qadamlari
1. **API:** `src/api/adminApi.ts` ga funksiya qo'sh. Mavjud naqsh:
   `export const getX = (token: string) => axios.get(\`${BASE_URL}/admin/x\`, { headers: headers(token) }).then((r) => r.data);`
   401 javobini `registerUnauthorizedHandler` avtomatik ushlaydi (loginga qaytaradi), qo'lda qayta ishlama.
2. **Sahifa:** `src/pages/AdminX.tsx`, `export default function AdminX({ token }: { token: string })`.
   Yaqin namuna sifatida mavjud sahifadan birini ol (`AdminReviews.tsx` kichik va ro'yxat + amallar naqshi bor).
3. **Menyu va route:** `src/App.tsx` da `React.lazy(() => import('./pages/AdminX'))`, `TABS` ga
   `{ key, label, path, icon }` (lucide-react ikonka), `getTabKeyFromPath` ga shart va `<Route>`.
4. **Backend:** endpoint yo'q bo'lsa — `../backend` da `api-endpoint` skill'i (admin route'lar `routes/admin/`).

## Qoidalar
- UI bo'laklari `src/components/ui/` dan (button, card, badge, dialog, input, table). Yangisini yozishdan oldin bor-yo'qligini tekshir.
- Menyu va matnlar o'zbekcha (mavjud uslub).
- Formalar: `react-hook-form` + `zod` (`@hookform/resolvers`). Foydalanuvchi HTML'i ko'rsatilsa — `DOMPurify`.
- Premium yoqish/o'chirish yoki to'lovga oid oqim — avval egasidan so'ra.
- Oxirida: `node .claude/skills/tekshir/tekshir.mjs`.
