import "./globals.css";

export const metadata = {
  title: "Tablero Gantt",
  description: "Proyectos, tareas, fechas, responsables y barras, fuera de Asana.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
