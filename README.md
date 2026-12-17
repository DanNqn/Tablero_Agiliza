# Tablero_Agiliza

Tablero Gantt en español, fuera de Asana. Muestra proyectos, tareas incompletas, fechas de inicio y de entrega, responsables y barras.

La app carga al abrir. El botón **Volver a pedir los datos actuales** vuelve a leer el tablero.

## Cómo se conecta Asana

El cliente de Asana corre solo en el servidor y lee `process.env.ASANA_ACCESS_TOKEN`.

El token no se envía al navegador y no se escribe en el código ni en este repositorio.

Definilo en el entorno del proceso, por ejemplo:

```bash
export ASANA_ACCESS_TOKEN
npm start
```

Si la variable no está definida, el tablero muestra datos de ejemplo, marcados como tales, y avisa que falta conectar Asana.

No hay login propio ni base de datos.

## Arranque

```bash
npm run build
npm start
```

El servidor escucha en `http://127.0.0.1:4173`, o en el puerto de `PORT`.
