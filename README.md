# Villa booking site

Luxury villa booking website (Next.js 16 + MongoDB), managed entirely from Telegram.

- Guests browse villas, pick dates on an availability calendar and send a booking request (no account needed).
- Every request arrives in Telegram with **Confirm / Decline** buttons. The guest's booking page shows the live status.
- Villas, photos, prices and bookings are all managed from the Telegram bot.

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Purpose |
|---|---|
| `MONGODB_URI`, `MONGODB_USER`, `MONGODB_PASSWORD` | MongoDB Atlas connection. Without them the site shows sample villas and booking is disabled. |
| `MONGODB_DB` | Database name (default `villas`) |
| `TELEGRAM_BOT_TOKEN` | From @BotFather |
| `ADMIN_KEY` | Secret: used for `/login` in the bot and to protect the webhook |
| `TELEGRAM_ADMIN_IDS` | Optional comma-separated Telegram chat IDs that are always admins |
| `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_TAGLINE` | Branding |
| `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_WHATSAPP` | Footer contact details |
| `NEXT_PUBLIC_CURRENCY` | ISO currency code (default `INR`) |

## Connect the Telegram bot

1. Create a bot with @BotFather and set `TELEGRAM_BOT_TOKEN`, then redeploy.
2. Open `https://YOUR-SITE/api/telegram/setup?key=ADMIN_KEY` once.
3. In Telegram, send `/login ADMIN_KEY` to the bot. Then `/help` lists every command.

Adding a villa:
```
/addvilla House of Tree | Udaipur, Rajasthan | 30000 | 8 | 4 | 4 | A modern villa surrounded by trees…
```
Then send photos (single or album). `/edit ID amenities Private pool, Wi-Fi, Chef` sets amenities.

## Develop
```
npm install
npm run dev
npm test
```
