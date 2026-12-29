# PremiumMarket

Telegram bilan bog'liq raqamli xizmatlarni (Telegram Premium, Stars, Boost, NFT va GIF) sotish platformasi.
Loyiha **veb-sayt**, **Telegram bot**, **umumiy backend** va **PostgreSQL** bazasidan iborat.
Hamma narsa **Docker ishlatilmasdan**, lokal kompyuterda ishga tushiriladi.

## Texnologiyalar

| Qism | Texnologiyalar | Port |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, Axios, React Hook Form, Zod | 5173 |
| Backend | Node.js, Express 5, TypeScript, CORS, dotenv | 5000 |
| Database | PostgreSQL 17, Prisma ORM 7 | 5432 |
| Telegram bot | Python 3.13, aiogram 3, aiohttp, python-dotenv | — |

## Papkalar tuzilishi

```text
PremiumMarket/
├── frontend/          React + TypeScript (Vite)
│   └── src/
│       ├── components/  common, layout, products, cart
│       ├── pages/       Home, Products, ProductDetail, Cart, Checkout, Profile, MyOrders, Login, Admin
│       ├── services/    api, auth, product, order, user
│       ├── contexts/    CartContext (savatcha, localStorage)
│       └── hooks, types, utils
├── backend/           Express + TypeScript
│   ├── prisma/schema.prisma
│   ├── prisma.config.ts
│   └── src/  config, modules, middleware, utils, lib, app.ts, server.ts
├── telegram-bot/      Python + aiogram
│   ├── handlers, keyboards, middlewares, services, utils, config
│   ├── main.py
│   └── requirements.txt
├── docs/
└── README.md
```

## Talab qilinadigan dasturlar

- Node.js 20+ va npm
- PostgreSQL 15+
- Python 3.11+
- Git
- Visual Studio Code (tavsiya etiladi)

Tekshirish:

```powershell
node -v; npm -v; psql --version; py --version; git --version
```

---

## 1. Environment variable'larni sozlash

Har bir qismning o'z `.env` fayli bor. Namunalar `.env.example` fayllarida.
**`.env` fayllari Git'ga yuklanmaydi** (`.gitignore` da).

Agar `.env` fayli yo'q bo'lsa, namunadan nusxa oling:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Copy-Item telegram-bot\.env.example telegram-bot\.env
```

**backend/.env**

| O'zgaruvchi | Tavsif |
|---|---|
| `PORT` | Backend porti (5000) |
| `DATABASE_URL` | PostgreSQL ulanish manzili. `YOUR_PASSWORD` o'rniga parolingizni yozing |
| `JWT_SECRET` | Sessiya tokenlarini xeshlash uchun uzun tasodifiy satr |
| `ADMIN_TELEGRAM_IDS` | Avtomatik admin bo'ladigan Telegram ID'lar (vergul bilan) |
| `SESSION_TTL_DAYS` | Sessiya muddati, kun (30) |
| `TELEGRAM_AUTH_MAX_AGE` | Telegram login ma'lumotining amal qilish muddati, soniya (86400) |
| `COOKIE_SECURE` | HTTPS'da `true` |
| `ALLOW_DEV_LOGIN` | Lokal test kirishni yoqish (production'da baribir o'chiq) |
| `TELEGRAM_BOT_TOKEN` | @BotFather bergan token |
| `CORS_ORIGIN` | Frontend manzili (`http://localhost:5173`) |
| `OPENAI_API_KEY` | AI yordamchi kaliti (ixtiyoriy) |
| `OPENAI_MODEL` | AI modeli (`gpt-6-luna`) |

Tasodifiy `JWT_SECRET` yaratish:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**frontend/.env**: `VITE_API_URL=http://localhost:5000`

**telegram-bot/.env**: `BOT_TOKEN`, `BACKEND_API_URL=http://localhost:5000`, `BOT_API_SECRET` (backend bilan bir xil)

> Parolda `@`, `#`, `/`, `:` kabi belgilar bo'lsa, ularni `DATABASE_URL` ichida URL-kodlash kerak (masalan `@` → `%40`).

## 2. PostgreSQL bazasini sozlash

1. PostgreSQL xizmati ishlayotganini tekshiring:
   ```powershell
   Get-Service postgresql*
   ```
   To'xtagan bo'lsa: `Start-Service postgresql-x64-17` (administrator sifatida).
2. `premium_market` bazasini yarating (parol so'raladi):
   ```powershell
   createdb -U postgres -h localhost premium_market
   ```
   yoki `psql` ichida: `CREATE DATABASE premium_market;`

## 3. Backend'ni ishga tushirish

```powershell
cd backend
npm install          # Prisma Client ham avtomatik generatsiya qilinadi
npm run db:check     # PostgreSQL ulanishini tekshirish
npm run dev          # http://localhost:5000
```

Tekshirish:

- `GET http://localhost:5000/` → `{ "message": "PremiumMarket API is running" }`
- `GET http://localhost:5000/health/db` → `{ "database": "connected" }`

Boshqa skriptlar: `npm run build`, `npm start`, `npm run typecheck`, `npm test`.

## 4. Prisma konfiguratsiyasi

- Sxema: `backend/prisma/schema.prisma`
- Sozlamalar: `backend/prisma.config.ts` (`DATABASE_URL` ni `.env` dan oladi)
- Generatsiya qilingan klient: `backend/src/generated/prisma` (Git'ga yuklanmaydi)
- Ulanish: `backend/src/lib/prisma.ts` (`@prisma/adapter-pg` orqali)

| Buyruq | Vazifasi |
|---|---|
| `npm run prisma:generate` | Prisma Client'ni qayta yaratish |
| `npm run prisma:migrate` | Sxemadagi o'zgarishlarni bazaga qo'llash (migratsiya) |
| `npm run prisma:studio` | Bazani brauzerda ko'rish |

Bazada 14 ta jadval bor: `users`, `sessions`, `categories`, `products`, `product_variants`, `orders`, `order_items`,
`order_status_history`, `payments`, `payment_webhook_events`, `support_conversations`, `support_messages`,
`notifications`, `admin_audit_logs`.

Qoidalar: ID'lar UUID, pul summalari `Decimal(14,2)`, buyurtma tarixiga tegishli yozuvlarni o'chirish taqiqlangan
(`onDelete: Restrict`), buyurtmada mahsulot nomi va narxi alohida saqlanadi (snapshot).

Sxemani o'zgartirgandan keyin yangi migratsiya yarating:

```powershell
npx prisma migrate dev --name qisqa_tavsif
```

## 5. Autentifikatsiya va foydalanuvchilar

Foydalanuvchi **Telegram bot orqali bir bosishda** kiradi — hech narsa yozish shart emas:

1. Saytda **"Telegram orqali kirish"** tugmasi bosiladi → backend bir martalik havola yaratadi
   (`https://t.me/<bot>?start=login_<token>`, 5 daqiqa amal qiladi) va brauzerga maxfiy `pm_login` cookie beradi.
2. Telegram ochiladi → foydalanuvchi botda **Start**, keyin **✅ Tasdiqlash** ni bosadi.
3. Bot foydalanuvchining Telegram ma'lumotlarini maxfiy kalit (`BOT_API_SECRET`) bilan backendga yuboradi.
4. Sayt har 2 soniyada holatni tekshiradi va tasdiqlangach `pm_session` (**HttpOnly**) cookie bilan avtomatik kiradi.

Himoya: havola faqat uni yaratgan brauzerda ishlaydi, bir martalik, 5 daqiqada eskiradi. Bot tasdiqlashdan oldin
"agar siz tugmani bosmagan bo'lsangiz, tasdiqlamang" deb ogohlantiradi. Bazada token va sessiyalarning faqat xeshi saqlanadi.

> Bu usul **localhost'da ham ishlaydi** va domen talab qilmaydi, lekin Telegram bot (`python main.py`) ishlab turishi kerak.

### Sozlash

| Fayl | O'zgaruvchi | Qiymat |
|---|---|---|
| `backend/.env` | `TELEGRAM_BOT_USERNAME` | Bot username, `@` belgisiz |
| `backend/.env` | `TELEGRAM_BOT_TOKEN` | @BotFather bergan token |
| `backend/.env` va `telegram-bot/.env` | `BOT_API_SECRET` | **Bir xil** uzun tasodifiy satr (allaqachon yaratilgan) |
| `telegram-bot/.env` | `BOT_TOKEN` | @BotFather bergan token |

Yangi `BOT_API_SECRET` yaratish: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Lokal ishlab chiqishda bot bo'lmasa, login sahifasidagi **"Dasturchi uchun: botsiz test kirish"** bo'limidan
foydalanish mumkin (faqat `ALLOW_DEV_LOGIN=true` va production bo'lmaganda ishlaydi).

Backend Telegram Login Widget'ni ham qo'llab-quvvatlaydi (`POST /auth/telegram`), u production'da domen bilan ishlatilishi mumkin.

**Rollar:** `CUSTOMER` (standart) va `ADMIN`. Rolni klient o'zi belgilay olmaydi.
Birinchi admin `backend/.env` dagi `ADMIN_TELEGRAM_IDS` orqali belgilanadi. Keyin admin paneldan boshqa adminlar
qo'shiladi. Admin o'z rolini o'zgartira olmaydi va o'zini bloklay olmaydi. Barcha admin amallari `admin_audit_logs` jadvaliga yoziladi.

### API (`/api/v1`)

Javob formati: `{ "success": true, "data": ..., "meta"?: ... }` yoki `{ "success": false, "error": { "code", "message", "details"? } }`

| Metod | Yo'l | Huquq | Vazifasi |
|---|---|---|---|
| GET | `/auth/bot-login/config` | hamma | Bot orqali kirish yoqilganmi |
| POST | `/auth/bot-login` | hamma | Kirishni boshlash, Telegram havolasini olish |
| GET | `/auth/bot-login/:id` | so'rovni boshlagan brauzer | Holat: PENDING / CONFIRMED / REJECTED / EXPIRED |
| POST | `/internal/bot/login/confirm` | faqat bot (`X-Bot-Secret`) | Botda tasdiqlash yoki rad etish |
| POST | `/auth/telegram` | hamma | Telegram Login Widget orqali kirish |
| POST | `/auth/dev-login` | faqat lokal | Test uchun kirish |
| POST | `/auth/logout` | hamma | Tizimdan chiqish (sessiya bekor qilinadi) |
| GET | `/auth/me` | kirgan | Joriy foydalanuvchi |
| GET | `/admin/users?search=&role=&page=&limit=` | admin | Foydalanuvchilar ro'yxati va qidiruv |
| GET | `/admin/users/:id` | admin | Foydalanuvchi profili |
| PATCH | `/admin/users/:id/role` | admin | Rolni o'zgartirish `{ "role": "ADMIN" }` |
| PATCH | `/admin/users/:id/block` | admin | Bloklash `{ "isBlocked": true }` |
| GET | `/admin/dashboard` | admin | Umumiy ko'rsatkichlar |
| GET | `/admin/orders?status=&search=&page=&limit=` | admin | Barcha buyurtmalar va qidiruv |
| GET | `/admin/orders/:id` | admin | Tafsilot, mijoz va holatlar tarixi |
| PATCH | `/admin/orders/:id/status` | admin | `{ "status": "PROCESSING" \| "COMPLETED" \| "REJECTED", "comment"? }` |
| PATCH | `/admin/orders/:id/note` | admin | Ichki izoh |
| GET, POST | `/admin/products` | admin | Barcha mahsulotlar, yangi qo'shish |
| GET, PUT | `/admin/products/:id` | admin | Mahsulot, variantlar va narxlar |
| PATCH | `/admin/products/:id/active` | admin | Sotuvga chiqarish yoki sotuvdan olish |
| GET | `/admin/categories` | admin | Kategoriyalar ro'yxati |
| GET | `/categories` | hamma | Faol kategoriyalar (mahsulotlar soni bilan) |
| GET | `/products?category=&search=&minPrice=&maxPrice=&featured=&sort=&page=&limit=` | hamma | Mahsulotlar, filtr va sahifalash |
| GET | `/products/:id` | hamma | Mahsulot (ID yoki slug), variantlar va majburiy maydonlar |
| GET | `/users/me` | kirgan | Profil va buyurtmalar soni |
| PATCH | `/users/me` | kirgan | Sozlama: `{ "languageCode": "uz" \| "ru" \| "en" }` |
| POST | `/orders` | kirgan | Buyurtma yaratish (daqiqasiga 10 ta) |
| GET | `/orders/me?status=&page=&limit=` | kirgan | O'z buyurtmalari |
| GET | `/orders/:id` | kirgan (faqat egasi) | Buyurtma tafsilotlari |

Buyurtma so'rovi namunasi:

```json
{
  "acceptTerms": true,
  "items": [
    { "productId": "…", "variantId": "…", "quantity": 1, "details": { "recipient_username": "@durov" } },
    { "productId": "…", "customAmount": 500, "details": { "recipient_username": "@durov" } }
  ]
}
```

Narx **faqat serverda** bazadagi joriy narxdan hisoblanadi; mijoz yuborgan narx e'tiborga olinmaydi. Mahsulot nomi,
variant va narx buyurtmaga nusxa (snapshot) sifatida saqlanadi, shuning uchun keyin narx o'zgarsa ham eski buyurtma o'zgarmaydi.
Yangi buyurtma `NEW` holatida, to'lov holati `PENDING` bo'ladi.

### Namuna katalog (seed)

```powershell
cd backend
npm run db:seed
```

5 ta kategoriya (Premium, Stars, Boost, NFT, GIF), 5 ta mahsulot va 18 ta variant qo'shiladi (ingliz va rus tarjimalari bilan). Buyruqni qayta ishlatsa
bo'ladi: faqat yo'q mahsulotlar qo'shiladi, admin o'zgartirgan narxlarga tegilmaydi. **Narxlar namuna sifatida qo'yilgan** — haqiqiy narxlarni keyinchalik admin panel yoki
Prisma Studio (`npm run prisma:studio`) orqali o'zgartiring.

Xavfsizlik: Helmet sarlavhalari, CORS faqat `CORS_ORIGIN` uchun, begona `Origin` dan kelgan POST/PATCH so'rovlari rad
etiladi (CSRF), login uchun so'rovlar soni cheklangan (15 daqiqada 20 ta), barcha kiruvchi ma'lumotlar Zod orqali tekshiriladi.

### Testlar

```powershell
cd backend
npm test
```

Testlar alohida `premium_market_test` bazasida ishlaydi (avtomatik yaratiladi) va asosiy bazaga tegmaydi.
Hozir 99 ta test bor: admin panel, bot API'si (katalog, buyurtma, admin, yordam, AI, bildirishnomalar), bot orqali kirish oqimi, Telegram imzosi, chiqish, sessiya muddati, rollar va admin huquqlari,
katalog filtrlari, buyurtma yaratish (server narxi, tekshiruvlar, boshqa foydalanuvchi buyurtmasini ko'ra olmaslik) va profil.

## 6. Frontend'ni ishga tushirish

```powershell
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Sahifalar:

| Manzil | Kim uchun |
|---|---|
| `/` | Bosh sahifa: banner, kategoriyalar, mashhur mahsulotlar, bot havolasi |
| `/products` | Mahsulotlar: kategoriya, narx va nom bo'yicha filtr, saralash, sahifalash |
| `/products/:id` | Mahsulot: variant yoki maxsus miqdor, qabul qiluvchi ma'lumotlari, savatchaga qo'shish |
| `/cart` | Savatcha (brauzerda saqlanadi, sahifa yangilansa yo'qolmaydi) |
| `/login` | Telegram bot orqali bir bosishda kirish |
| `/checkout` | Buyurtmani tasdiqlash (faqat kirganlar) |
| `/profile` | Shaxsiy kabinet (faqat kirganlar) |
| `/my-orders`, `/my-orders/:id` | Buyurtmalar ro'yxati va tafsiloti, holat bo'yicha filtr (faqat kirganlar) |
| `/admin` | Admin panel: umumiy ko'rsatkichlar (faqat admin) |
| `/admin/orders`, `/admin/orders/:id` | Buyurtmalar: qidiruv, holat, rad etish sababi, ichki izoh, tarix |
| `/admin/products`, `/admin/products/create`, `/admin/products/:id/edit` | Mahsulot, variant va narxlar (3 tilda) |
| `/admin/users` | Foydalanuvchilarni boshqarish (faqat admin) |

Kirmagan foydalanuvchi himoyalangan sahifaga kirsa, `/login` ga yo'naltiriladi va kirgandan keyin o'sha sahifaga qaytadi.

### Tillar (EN / UZ / RU)

- **Asosiy til — ingliz tili.** Foydalanuvchi header'dagi bayroqli menyudan (mobilda menyu ichida) yoki
  Profil → Sozlamalar → Til bo'limidan tilni almashtiradi. Tanlov brauzerda (`pm_lang`) saqlanadi.
  Kirgan foydalanuvchi uchun u serverga ham yoziladi (`languageCode`): bot xabarlari shu tilda yuboriladi.
- Interfeys matnlari `frontend/src/i18n/` da: `en.ts` (asosiy), `uz.ts`, `ru.ts`. Yangi matn qo'shganda uni uchala
  faylga ham yozing. TypeScript tushirib qoldirilgan kalitni xato deb ko'rsatadi.
- Pul va sana tilga qarab formatlanadi: `59,000 UZS` / `59 000 so‘m` / `59 000 сум`.
- Frontend har so'rovga `Accept-Language` sarlavhasini qo'shadi. Backend katalog nomlari, maydon xatolari va
  buyurtma qatorlarini shu tilda qaytaradi. Til ko'rsatilmasa ingliz tili ishlatiladi. Uni `?lang=ru` bilan ham
  berish mumkin.
- Katalog tarjimalari bazada: `categories`, `products` va `product_variants` jadvallaridagi `translations` (JSON)
  ustuni, masalan `{"en": {"name": "1 month"}, "ru": {"name": "1 месяц"}}`. Asosiy (o'zbekcha) matn oddiy
  ustunlarda qoladi. Tarjima bo'lmasa o'zbekcha matn ko'rsatiladi.
- Buyurtmadagi mahsulot nomlari buyurtma berilgan paytdagi tilda saqlanadi va keyin o'zgarmaydi.

## 7. Telegram botni ishga tushirish

```powershell
cd telegram-bot
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python main.py
```

> PowerShell skriptlarni bloklasa, bir marta bajaring:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

Bot faqat backend orqali ishlaydi, shuning uchun **avval backendni** ishga tushiring. Saytdagi kirish tugmasi ham shu bot orqali ishlaydi.

**Mijoz uchun:** xizmatlar katalogi, buyurtma berish (tayyor variant yoki maxsus miqdor), buyurtmalarim va bekor qilish,
yordam, til (UZ / RU / EN). Buyruqlar: `/start`, `/shop`, `/orders`, `/support`, `/lang`, `/cancel`.

**Admin uchun** (`/admin` yoki menyudagi tugma, faqat `ADMIN` rolida): buyurtmalar ro'yxati, ishni boshlash, bajarildi,
sabab bilan rad etish, murojaatlarga javob, statistika. Admin xabar olishi uchun botga kamida bir marta `/start` yozgan bo'lishi kerak.

**Bildirishnomalar:** backend ularni `notifications` jadvaliga yozadi, bot har 3 soniyada yuborilmaganlarini olib Telegram'ga jo'natadi.
Bot o'chib qolsa ham xabar 24 soat navbatda turadi. Saytda berilgan buyurtmalar haqida ham xabar keladi.

**AI yordamchi** botda vaqtincha o'chirilgan. Kodi `telegram-bot/handlers/ai.py` va `backend/src/modules/ai` da saqlanadi, lekin ulanmagan.

**To'lov hali ulanmagan:** buyurtma `NEW` holatida yaratiladi, admin uni qo'lda bajaradi, to'lov holati `PENDING` bo'lib qoladi.

Bot API'si: `/api/v1/internal/bot/*` (`X-Bot-Secret` va `X-Telegram-Id` sarlavhalari), kodi `backend/src/modules/internal/bot.app.routes.ts` da.
Bitta token bilan bot bir vaqtda faqat **bitta** joyda ishlashi mumkin.

## Ishga tushirish tartibi (qisqacha)

Uchta alohida terminal oching:

1. `cd backend; npm run dev`
2. `cd frontend; npm run dev`
3. `cd telegram-bot; .\.venv\Scripts\Activate.ps1; python main.py`

## Xavfsizlik

- Token, parol va API kalitlari faqat `.env` fayllarida saqlanadi va Git'ga yuklanmaydi.
- Eski botda ochiq yozilgan token va OpenAI kalitini bekor qilib, yangilarini oling.
