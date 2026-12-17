export function sampleBoard(fetchedAt) {
  return {
    source: "sample",
    sample: true,
    fetchedAt,
    notice:
      "Datos de ejemplo. Falta conectar Asana: el servidor no tiene definido ASANA_ACCESS_TOKEN. Estos datos no vienen de Asana.",
    projects: [
      {
        gid: "sample-proceso",
        name: "Proceso de requerimientos",
        workspace: null,
        tasks: [
          {
            gid: "sample-1",
            name: "Registrar el ingreso del requerimiento",
            assignee: "Receptor",
            start: "2026-12-10",
            due: "2026-12-12",
          },
          {
            gid: "sample-2",
            name: "Evaluar y pedir información faltante",
            assignee: "Project Manager",
            start: "2026-12-12",
            due: "2026-12-16",
          },
          {
            gid: "sample-3",
            name: "Clasificar y asignar con plazo",
            assignee: "Project Manager",
            start: "2026-12-16",
            due: "2026-12-18",
          },
          {
            gid: "sample-4",
            name: "Resolver el hotfix pedido por el cliente",
            assignee: "Responsable de Hotfix",
            start: "2026-12-17",
            due: "2026-12-18",
          },
          {
            gid: "sample-5",
            name: "Avisar al cliente cuando el trabajo termine",
            assignee: "Project Manager",
            start: null,
            due: "2026-12-22",
          },
          {
            gid: "sample-6",
            name: "Definir el criterio de cierre con el cliente",
            assignee: null,
            start: null,
            due: null,
          },
        ],
      },
      {
        gid: "sample-cambios",
        name: "Cambios e implementación",
        workspace: null,
        tasks: [
          {
            gid: "sample-7",
            name: "Aplicar el cambio menor en el sistema",
            assignee: "Responsable de Cambios",
            start: "2026-12-15",
            due: "2026-12-22",
          },
          {
            gid: "sample-8",
            name: "Acompañar la carga inicial de datos",
            assignee: "Responsable de Implementación",
            start: "2026-12-18",
            due: "2026-12-20",
          },
          {
            gid: "sample-9",
            name: "Confirmar que la importación quedó usable",
            assignee: "Responsable de Implementación",
            start: "2026-12-21",
            due: null,
          },
          {
            gid: "sample-10",
            name: "Revisar alcance si el pedido cambia",
            assignee: "Project Manager",
            start: null,
            due: null,
          },
        ],
      },
      {
        gid: "sample-desarrollo",
        name: "Desarrollo del tablero",
        workspace: null,
        tasks: [
          {
            gid: "sample-11",
            name: "Planificar el sprint del módulo nuevo",
            assignee: "Líder de Desarrollo",
            start: "2026-12-14",
            due: "2026-12-19",
          },
          {
            gid: "sample-12",
            name: "Construir la lectura de proyectos y tareas",
            assignee: "Líder de Desarrollo",
            start: "2026-12-19",
            due: "2026-12-29",
          },
          {
            gid: "sample-13",
            name: "Avisar al Project Manager si el plazo está por vencer",
            assignee: null,
            start: null,
            due: "2026-12-26",
          },
          {
            gid: "sample-14",
            name: "Documentar el criterio de terminado del sprint",
            assignee: "Líder de Desarrollo",
            start: null,
            due: null,
          },
        ],
      },
    ],
  };
}
