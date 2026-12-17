# Tablero_Agiliza

Tablero Gantt en español, fuera de Asana. Muestra proyectos, tareas incompletas, fechas de inicio y de entrega, responsables y barras.

La app carga al abrir. El botón **Volver a pedir los datos actuales** vuelve a leer el tablero.

## Cómo se conecta Asana

El cliente de Asana corre solo en el servidor y lee `process.env.ASANA_ACCESS_TOKEN`.

El token no se envía al navegador y no se escribe en el código ni en este repositorio.

Si la variable no está definida, el tablero muestra datos de ejemplo, marcados como tales, y avisa que falta conectar Asana.

No hay login propio ni base de datos.

## Arranque

```bash
npm install
npm run build
npm start
```

En desarrollo también se puede usar `npm run dev`. El servidor de Next escucha el puerto de `PORT`, o el 3000 si no está definido.
