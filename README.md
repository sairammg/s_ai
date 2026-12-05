# s.ai lab

**Plataforma de práctica para estudiantes de medicina.**
Banco de preguntas, simulacros con tiempo, casos clínicos y un tutor con IA que te explica las cosas a tu manera.

🔗 **[www.sailab.com.mx](https://www.sailab.com.mx)**

---

## Qué tiene

- **Temario y práctica**: preguntas por tema con explicación, y tu avance real por tema. Si no has practicado algo, dice «sin practicar», no un porcentaje inventado.
- **Exámenes simulacros**: exámenes completos con tiempo, como el día del parcial.
- **Farmadle**: adivina el fármaco a partir de un caso clínico, con un caso del día gratis para todos.
- **Tutor con IA**: conversación en streaming que recuerda cómo pediste que te explicaran, con tus hilos guardados.
- **«Explícamelo de otra forma»**: otra explicación de la misma pregunta cuando la primera no te convenció.
- **Plan semanal**: cuántos minutos estudiar y qué tareas tocan cada día.
- **Entrar con tu correo**: te llega un código de seis dígitos; la contraseña es opcional.

La materia con contenido hoy es **Farmacología** (teoría y laboratorio). Vienen más.

## Stack

| Capa | Herramienta |
|---|---|
| Framework | [Next.js 14](https://nextjs.org) (App Router) + TypeScript |
| Estilos | Tailwind CSS con un sistema de diseño propio |
| Auth y base de datos | [Supabase](https://supabase.com) (Postgres + RLS) |
| IA | [Claude](https://www.anthropic.com) de Anthropic |
| Despliegue | Docker en un VPS propio con Coolify |

El contenido de pago nunca llega al navegador sin permiso: el muro vive en el servidor (`/api/contenido`) y `data/` está fuera de `public/`.

## Correrlo en local

Necesitas Node 18 o más, un proyecto de Supabase y una API key de Anthropic.

```bash
git clone https://github.com/sairammg/s_ai.git
cd s_ai
npm install
cp .env.example .env.local   # y llena las variables
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) (no `0.0.0.0`: Safari la rechaza).

Variables en `.env.local`:

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | A dónde regresa el enlace de acceso |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Llave pública de Supabase |
| `ANTHROPIC_API_KEY` | Solo servidor. Nunca con prefijo `NEXT_PUBLIC_` |

El esquema de la base vive en `supabase/`. Para producción, ver [README-DEPLOY.md](README-DEPLOY.md).

## Licencia

El **código** es [MIT](LICENSE): úsalo, cópialo y modifícalo.

El **contenido educativo** (todo lo que hay en `data/`: preguntas, explicaciones, casos clínicos y simulacros) **no** es MIT: tiene todos los derechos reservados y no se puede copiar, redistribuir ni vender sin permiso por escrito. Los detalles están en [data/LICENSE](data/LICENSE).

---

Hecho por Sairam Martínez · [www.sailab.com.mx](https://www.sailab.com.mx)
