# Deployment Guide — Aivanta (Ubuntu VPS)

## Current Live Deployment

- **App path**: `/home/azureuser/llm-cost-optimizer`
- **Process manager**: PM2 (`llm-cost-optimizer` on `127.0.0.1:3000`)
- **Reverse proxy**: Nginx (`/etc/nginx/sites-available/meterline.20.212.59.207.sslip.io`)
- **Live HTTP URL**: `http://meterline.20.212.59.207.sslip.io`

## Standard Deploy / Update Commands

```bash
cd /home/azureuser/llm-cost-optimizer
npm ci
npm run lint && npm run typecheck && npm run test
npm run build
pm2 restart llm-cost-optimizer --update-env
```

## Enable HTTPS (Let's Encrypt)

```bash
sudo certbot --nginx -d your-domain.com
# Then update NEXT_PUBLIC_APP_URL=https://your-domain.com in .env.local
pm2 restart llm-cost-optimizer --update-env
```

## Database Migrations (Supabase)

Run in order in Supabase SQL Editor:
1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_saas.sql`
