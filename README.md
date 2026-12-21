# Trastienda 24

Sitio de trastienda24.com.

- `public/`: los archivos que se publican (página, términos, ejemplos, letras e imágenes).
- `wrangler.jsonc`: le dice a Cloudflare qué carpeta publicar y que use `404.html` para direcciones que no existen.
- `herramientas/`: scripts para generar los términos y recalcular la política de seguridad (CSP).

Cada cambio que llega a la rama `main` se publica solo en Cloudflare.
