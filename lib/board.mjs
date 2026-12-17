import { AsanaError, calendarDateFromInstant, listAll, taskDates } from "./asana.mjs";
import { sampleBoard } from "./sample.mjs";

const MAX_PROJECTS = 40;
const MAX_TASKS_PER_PROJECT = 200;
const HIDDEN_PROJECT_STATUSES = new Set(["on_hold", "complete", "dropped"]);

function readToken() {
  const raw = process.env.ASANA_ACCESS_TOKEN;
  if (typeof raw !== "string") return "";
  let token = raw.trim();
  if (
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith("'") && token.endsWith("'"))
  ) {
    token = token.slice(1, -1).trim();
  }
  if (/^bearer\s+/i.test(token)) token = token.replace(/^bearer\s+/i, "").trim();
  return token;
}

function publicTags(task) {
  if (!Array.isArray(task.tags)) return [];
  return task.tags
    .map((tag) => {
      if (typeof tag === "string") {
        const name = tag.trim();
        return name ? { name, color: null } : null;
      }
      const name = typeof tag?.name === "string" ? tag.name.trim() : "";
      if (!name) return null;
      const color = typeof tag?.color === "string" && tag.color.trim() ? tag.color.trim() : null;
      return { name, color };
    })
    .filter(Boolean);
}

function projectStatus(project) {
  const statusType = project?.current_status_update?.status_type;
  if (typeof statusType === "string" && statusType.trim()) {
    return statusType.trim().toLowerCase();
  }
  if (typeof project?.status === "string" && project.status.trim()) {
    return project.status.trim().toLowerCase();
  }
  const color = project?.current_status?.color;
  if (color === "blue") return "on_hold";
  if (color === "complete") return "complete";
  return null;
}

export function projectIsVisible(project) {
  const status = projectStatus(project);
  return !status || !HIDDEN_PROJECT_STATUSES.has(status);
}

export function publicTask(task) {
  const dates = taskDates(task);
  const created = task.created || calendarDateFromInstant(task.created_at) || null;
  const start = dates.start || created || null;
  return {
    gid: task.gid,
    name: task.name || "Tarea sin nombre",
    assignee: typeof task.assignee === "string" ? task.assignee : task.assignee?.name || null,
    start,
    due: dates.due,
    tags: publicTags(task),
  };
}

async function loadAsanaBoard(token, fetchedAt) {
  const workspaces = await listAll(token, "/workspaces", {
    opt_fields: "name",
    limit: 100,
  });

  const projects = [];
  let truncated = false;

  for (const workspace of workspaces) {
    const workspaceProjects = await listAll(token, "/projects", {
      workspace: workspace.gid,
      archived: "false",
      opt_fields: "name,archived,current_status_update.status_type,current_status.color",
      limit: 100,
    });

    for (const project of workspaceProjects) {
      if (!projectIsVisible(project)) continue;

      if (projects.length >= MAX_PROJECTS) {
        truncated = true;
        break;
      }

      const tasks = await listAll(token, "/tasks", {
        project: project.gid,
        completed_since: "now",
        opt_fields: "name,assignee.name,start_on,due_on,start_at,due_at,created_at,completed,tags.name,tags.color",
        limit: 100,
      });

      const incomplete = tasks.filter((task) => task.completed !== true);
      if (incomplete.length > MAX_TASKS_PER_PROJECT) truncated = true;

      projects.push({
        gid: project.gid,
        name: project.name || "Proyecto sin nombre",
        workspace: workspaces.length > 1 ? workspace.name || null : null,
        tasks: incomplete.slice(0, MAX_TASKS_PER_PROJECT).map(publicTask),
      });
    }

    if (truncated && projects.length >= MAX_PROJECTS) break;
  }

  return {
    source: "asana",
    sample: false,
    fetchedAt,
    notice: truncated
      ? "Se muestran los primeros proyectos y tareas incompletas leídos de Asana."
      : null,
    projects,
  };
}

export async function loadBoard() {
  const fetchedAt = new Date().toISOString();
  const token = readToken();

  if (!token) {
    const board = sampleBoard(fetchedAt);
    board.projects = board.projects.filter(projectIsVisible).map((project) => ({
      gid: project.gid,
      name: project.name,
      workspace: project.workspace,
      tasks: project.tasks.map(publicTask),
    }));
    return board;
  }

  try {
    return await loadAsanaBoard(token, fetchedAt);
  } catch (error) {
    if (error instanceof AsanaError) throw error;
    throw new AsanaError("No se pudieron leer los datos de Asana.", 502);
  }
}

export function publicError(error) {
  if (error instanceof AsanaError) {
    return {
      error: error.message,
      status: error.status >= 400 && error.status < 600 ? error.status : 502,
    };
  }
  return { error: "No se pudieron cargar los datos del tablero.", status: 500 };
}
