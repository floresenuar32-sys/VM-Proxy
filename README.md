# Duckplay

Plataforma con proxy (Ultraviolet + Bare) lista para desplegar.

## Desplegar en Render (recomendado)

1. Crea una cuenta en [render.com](https://render.com) (puedes entrar con GitHub).
2. Crea un **nuevo repositorio** en GitHub y sube esta carpeta:
   ```bash
   git init
   git add .
   git commit -m "Duckplay v1"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/duckplay.git
   git push -u origin main
   ```
3. En Render:
   - **New → Web Service**
   - Conecta el repositorio de GitHub
   - Configuración:
     - **Name:** duckplay (o el que quieras)
     - **Runtime:** Node
     - **Build Command:** `npm install`
     - **Start Command:** `npm start`
     - **Instance Type:** Free
   - Clic en **Create Web Service**
4. Espera a que termine el deploy. Te dará una URL tipo:
   `https://duckplay-xxxx.onrender.com`

Listo. Abre esa URL y el proxy debería funcionar.

## Local

```bash
npm install
npm start
```

Abre `http://localhost:3000`

## Rutas importantes

| Ruta        | Uso                          |
|-------------|------------------------------|
| `/`         | Interfaz principal           |
| `/fq/`      | Bare server                  |
| `/a/`       | Prefijo Ultraviolet          |
| `/baremux/` | BareMux                      |
| `/epoxy/`   | Epoxy Transport              |
| `/api/health` | Estado del servicio        |

## Notas

- Render free se duerme tras ~15 min sin uso. La primera carga después puede tardar ~30-50 s.
- Si el proxy falla, revisa en Render → Logs que el servicio esté "Live".
- Node 18+ requerido.
