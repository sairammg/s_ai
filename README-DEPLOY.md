# 🚀 s_ai — Deploy a producción (Next.js + Supabase + Vercel)

Sigue estos pasos **en orden**. Cada uno toma 2-5 min. Lo que necesitas: una cuenta de
GitHub, una de [Vercel](https://vercel.com), una de [Supabase](https://supabase.com) y una
API key de [Anthropic](https://console.anthropic.com). Todo tiene plan gratis para empezar
(Anthropic se paga por uso, centavos por mapa).

---

## 1) Anthropic API key (la IA del mapa de estudio)
1. Entra a https://console.anthropic.com → **API Keys** → **Create Key**.
2. Cárgale saldo en **Billing** (con $5 USD te sobra para cientos de mapas).
3. Copia la key `sk-ant-...` (la pegas en el paso 5). **Nunca la subas a GitHub.**

## 2) Supabase (auth + base de datos)
1. Crea un proyecto en https://supabase.com → **New project** (elige región cercana, ej. *East US*).
2. Cuando esté listo: **SQL Editor → New query**, pega TODO el contenido de
   `supabase/schema.sql` y dale **Run**. Eso crea tablas, RLS, el trigger de alta y el
   anti-roleo.
3. **Authentication → Providers → Email**: deja activado **Email** (magic link). Apaga
   "Confirm email" si quieres entrada inmediata.
4. **Authentication → URL Configuration → Redirect URLs**: agrega
   `https://TU-DOMINIO.vercel.app/auth/callback` (lo sabrás tras el paso 4; puedes volver).
5. **Project Settings → API**: copia `Project URL` y la `anon public` key (para el paso 5).

## 3) Sube el código a GitHub
```bash
cd s_ai
git init && git add . && git commit -m "s_ai producción"
# crea un repo nuevo en github.com y luego:
git remote add origin https://github.com/TU-USUARIO/s_ai.git
git push -u origin main
```

## 4) Deploy en Vercel
1. https://vercel.com → **Add New → Project** → importa tu repo de GitHub.
2. Framework: **Next.js** (lo detecta solo). Dale **Deploy**.
3. Copia tu dominio (`https://s_ai-xxxx.vercel.app`) y pégalo en el paso 2.4 de Supabase
   (Redirect URLs) **y** en Supabase → Authentication → URL Configuration → **Site URL**.

## 5) Variables de entorno (en Vercel)
Vercel → tu proyecto → **Settings → Environment Variables**. Agrega las 3 (toma los valores
de `.env.example`):

| Nombre | Valor | Dónde sale |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://....supabase.co` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | Supabase → Settings → API |
| `ANTHROPIC_API_KEY` | `sk-ant-...` | Anthropic console |

Luego **Deployments → ⋯ → Redeploy** para que tomen efecto.

## 6) Probar
1. Abre tu dominio → escribe tu correo → te llega el magic link → entras a `/app`.
2. La app (tu prototipo) carga ya autenticada. PDF funciona de inmediato.
3. Para probar el **mapa con IA** necesitas acceso `deep`: genera un código en Supabase
   (SQL Editor):
   ```sql
   insert into public.codigos (codigo, comprador, caduca_en)
   values ('SAI-DEMO-2026', 'prueba', now() + interval '30 days');
   ```
   Canjéalo desde la app (paywall → "Tengo un código"). Listo: el botón de mapa con IA queda activo.

---

## Cómo cobras (sin Stripe, por ahora)
- El alumno toca **Desbloquea** → lo mandas a tu WhatsApp.
- Recibes la transferencia, generas un código (SQL de arriba) y se lo das.
- Él lo canjea → acceso `deep` de por vida para esa cuenta. Un código = un uso (anti-roleo).

## Local (opcional, para desarrollar)
```bash
npm install
cp .env.example .env.local   # y rellena los 3 valores
npm run dev                   # http://localhost:3000
```

## Pendiente de cablear (Fase 2 — te lo dejo listo, falta conectar botones del prototipo)
- En `public/app.html`, el botón **"Generar mapa con IA"** debe hacer `fetch('/api/mapa-estudio', …)`
  con el resultado del diagnóstico, y pintar el JSON que regresa.
- El **canje de código** del paywall debe hacer `fetch('/api/canjear', { body: { codigo } })`.
- Guardar sesiones/mapas en Supabase (tablas `sesiones`/`mapas`) si quieres historial.
  Avísame y lo cableo.
