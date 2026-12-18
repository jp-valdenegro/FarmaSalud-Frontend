# Frontend FarmaSalud (React + Vite)

Interfaz web que consume la API de `backend/api.py`.

## Ejecutar
1. Levantar la API (`cd backend && uvicorn api:app --reload`, en `http://localhost:8000`).
2. En esta carpeta:
   ```
   npm install
   npm run dev
   ```
3. Abrir `http://localhost:5173`.

Si la API está en otra dirección, copie `.env.example` a `.env` y cambie `VITE_API_URL`.
`npm run build` genera la versión estática en `dist/`.

## Pantallas
- **Clientes:** alta, ficha, editar perfil y eliminar perfil.
- **Productos:** alta, ficha, cambiar precio y eliminar ficha.
- **Nueva venta:** cliente y varias líneas (producto y cantidad); si una falla, no se registra ninguna.
- **Reportes:** ventas por producto, resumen de cliente (progreso a la siguiente categoría y últimas compras) y fidelización por período.

Los errores de negocio de la API (400/404) se muestran con su mensaje. Los reportes de cliente y fidelización requieren Oracle real.
