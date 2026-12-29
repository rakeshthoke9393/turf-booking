# Apne computer pe chalana (local server)

Ye testing ke liye hai. Play Store wali app ko internet wala database chahiye (Supabase), kyunki customers ke phone aapke computer tak nahi pahunch sakte.

## Pehli baar

1. [Docker Desktop](https://www.docker.com/products/docker-desktop/) install karke chalu karo.
2. `local` folder me `.env.example` ki copy banao, naam `.env` rakho, aur dono password badal do (sirf letters aur numbers).
3. `local` folder me terminal kholo aur chalao: `docker compose up -d --build`

## Kholna

- App: http://localhost:3000
- Admin panel: http://localhost:3000/owner (ID: turf ka owner mobile number, password: `OWNER_PASSWORD`)
- Database dekhna aur edit karna: http://localhost:8080 (System: PostgreSQL, Server: `db`, Username: `postgres`, Password: `DB_PASSWORD`, Database: `turfbook`)
- Sab theek hai ya nahi: http://localhost:3000/api/health

## Baad me

- Band karna: `docker compose down`. Data safe rehta hai. (`down -v` data bhi mita deta hai.)
- Naya schema chalana: `docker compose exec -T db psql -U postgres -d turfbook -f /docker-entrypoint-initdb.d/schema.sql`

Apna PostgreSQL pehle se hai to `supabase/schema.sql` usme bhi seedha chalega (version 13 ya upar). Par app ko uske saath PostgREST bhi chahiye, jo upar wala setup khud chalata hai.
