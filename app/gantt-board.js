"use client";

import { useEffect, useRef } from "react";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DAY_WIDTH = 28;
const COMPACT_DAY_WIDTH = 16;

function todayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function parseDay(key) {
  if (!key) return null;
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(key, amount) {
  const date = parseDay(key);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function formatDay(key) {
  const date = parseDay(key);
  if (!date) return "Sin fecha";
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function formatStamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `Última lectura: ${date.toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
  })}`;
}

function weekday(key) {
  return parseDay(key).getUTCDay();
}

function collectRange(projects, fromMonth) {
  const today = todayKey();
  let min = fromMonth ? `${fromMonth}-01` : today;
  let max = fromMonth ? `${fromMonth}-01` : today;

  for (const project of projects) {
    for (const task of project.tasks || []) {
      for (const key of [task.start, task.due]) {
        if (!key) continue;
        if (!fromMonth && key < min) min = key;
        if (fromMonth && key >= `${fromMonth}-01` && key < min) min = key;
        if (key > max) max = key;
      }
    }
  }

  if (fromMonth) {
    const monthStart = `${fromMonth}-01`;
    if (min < monthStart) min = monthStart;
    if (max < monthStart) max = monthStart;
  }

  const startMonth = `${min.slice(0, 7)}-01`;
  const maxDate = parseDay(max);
  const endMonth = new Date(Date.UTC(maxDate.getUTCFullYear(), maxDate.getUTCMonth() + 1, 0))
    .toISOString()
    .slice(0, 10);

  return { start: startMonth, end: endMonth };
}

function taskVisible(task, fromMonth) {
  if (!fromMonth) return true;
  const from = `${fromMonth}-01`;
  const dates = [task.start, task.due].filter(Boolean);
  if (!dates.length) return true;
  const last = dates.reduce((latest, key) => (key > latest ? key : latest));
  return last >= from;
}

function assigneeName(task) {
  return typeof task.assignee === "string" ? task.assignee.trim() : "";
}

function taskMatchesAssignee(task, assignee) {
  if (!assignee || assignee === "all") return true;
  const name = assigneeName(task);
  if (assignee === "none") return !name;
  return name === assignee;
}

function taskTagNames(task) {
  if (!Array.isArray(task.tags)) return [];
  return task.tags
    .map((tag) => (typeof tag?.name === "string" ? tag.name.trim() : ""))
    .filter(Boolean);
}

function taskMatchesTags(task, selectedTags) {
  if (!selectedTags || !selectedTags.length) return true;
  const names = new Set(taskTagNames(task));
  return selectedTags.some((name) => names.has(name));
}

function filterProjects(projects, fromMonth, assignee, selectedTags) {
  return projects
    .map((project) => ({
      ...project,
      tasks: (project.tasks || []).filter(
        (task) =>
          taskVisible(task, fromMonth) &&
          taskMatchesAssignee(task, assignee) &&
          taskMatchesTags(task, selectedTags)
      ),
    }))
    .filter((project) => project.tasks.length > 0);
}

function collectTags(projects) {
  const byName = new Map();
  for (const project of projects || []) {
    for (const task of project.tasks || []) {
      for (const tag of Array.isArray(task.tags) ? task.tags : []) {
        const name = typeof tag?.name === "string" ? tag.name.trim() : "";
        if (!name) continue;
        const color = typeof tag?.color === "string" && tag.color.trim() ? tag.color.trim() : null;
        const previous = byName.get(name);
        if (!previous) {
          byName.set(name, { name, color });
        } else if (!previous.color && color) {
          byName.set(name, { name, color });
        }
      }
    }
  }
  return [...byName.values()].sort((left, right) => left.name.localeCompare(right.name, "es"));
}

function collectAssignees(projects) {
  const names = new Set();
  for (const project of projects || []) {
    for (const task of project.tasks || []) {
      const name = assigneeName(task);
      if (name) names.add(name);
    }
  }
  return [...names].sort((left, right) => left.localeCompare(right, "es"));
}

function emptyFilterMessage(fromMonth, assignee, selectedTags) {
  const hasAssignee = assignee && assignee !== "all";
  const hasTags = selectedTags.length > 0;
  if (hasTags && fromMonth && hasAssignee) {
    return "No hay tareas con esos filtros desde ese mes en adelante.";
  }
  if (hasTags && hasAssignee) {
    return "No hay tareas de ese responsable con esas etiquetas.";
  }
  if (hasTags && fromMonth) {
    return "No hay tareas con esas etiquetas desde ese mes en adelante.";
  }
  if (hasTags) {
    return "No hay tareas con esas etiquetas.";
  }
  if (fromMonth && hasAssignee) {
    return "No hay tareas de ese responsable desde ese mes en adelante.";
  }
  if (hasAssignee) {
    return "No hay tareas de ese responsable.";
  }
  return "No hay tareas desde ese mes en adelante.";
}

function daysBetween(start, end) {
  const days = [];
  let cursor = start;
  while (cursor <= end) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

function offsetOf(day, start) {
  return Math.round((parseDay(day) - parseDay(start)) / 86400000);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function dayClass(day, today) {
  const classes = ["day"];
  const week = weekday(day);
  if (week === 0 || week === 6) classes.push("weekend");
  if (day === today) classes.push("today");
  return classes.join(" ");
}

function renderDays(days, withNumbers, dayWidth) {
  const today = todayKey();
  return days
    .map((day) => {
      const number = parseDay(day).getUTCDate();
      const show = withNumbers && (dayWidth >= 16 || number === 1 || number % 7 === 1);
      return `<div class="${dayClass(day, today)}">${show ? number : ""}</div>`;
    })
    .join("");
}

function renderMark(task, start) {
  const from = task.start;
  const to = task.due;
  if (from && to) {
    const leftDay = from < to ? from : to;
    const rightDay = from < to ? to : from;
    const left = offsetOf(leftDay, start);
    const span = offsetOf(rightDay, start) - left + 1;
    const dayWidth = task.dayWidth || DAY_WIDTH;
    return `<div class="bar" data-start="${escapeHtml(leftDay)}" data-due="${escapeHtml(rightDay)}" style="left:${left * dayWidth + 2}px;width:${Math.max(8, span * dayWidth - 4)}px"></div>`;
  }
  return "";
}

function renderMonthLabels(days, dayWidth) {
  const bands = [];
  let index = 0;
  while (index < days.length) {
    const month = days[index].slice(0, 7);
    let count = 0;
    while (index + count < days.length && days[index + count].slice(0, 7) === month) count += 1;
    const date = parseDay(days[index]);
    const label = `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
    bands.push(`<div class="month-band" style="width:${count * dayWidth}px"><span class="month-label">${label}</span></div>`);
    index += count;
  }
  return `<div class="month-row">${bands.join("")}</div>`;
}

function renderTrack(task, days, start, withNumbers, dayWidth) {
  return `
    <div class="track">
      ${withNumbers ? renderMonthLabels(days, dayWidth) : ""}
      <div class="days">${renderDays(days, withNumbers, dayWidth)}</div>
      ${withNumbers ? "" : renderMark({ ...task, dayWidth }, start)}
    </div>
  `;
}

function formatStart(task) {
  return formatDay(task.start);
}

const ASANA_TAG_COLORS = new Set([
  "dark-blue",
  "dark-brown",
  "dark-green",
  "dark-orange",
  "dark-pink",
  "dark-purple",
  "dark-red",
  "dark-teal",
  "dark-warm-gray",
  "light-blue",
  "light-green",
  "light-orange",
  "light-pink",
  "light-purple",
  "light-red",
  "light-teal",
  "light-warm-gray",
  "light-yellow",
  "red",
  "orange",
  "yellow-orange",
  "yellow",
  "yellow-green",
  "green",
  "blue-green",
  "aqua",
  "blue",
  "indigo",
  "purple",
  "magenta",
  "hot-pink",
  "pink",
  "cool-gray",
]);

function tagClass(color) {
  if (typeof color !== "string") return "tag-neutral";
  const key = color.trim().toLowerCase();
  return ASANA_TAG_COLORS.has(key) ? `tag-${key}` : "tag-neutral";
}

function renderTags(task) {
  const tags = Array.isArray(task.tags) ? task.tags.filter((tag) => tag && tag.name) : [];
  if (!tags.length) return "";
  return `<span class="tags">${tags
    .map((tag) => {
      const color = typeof tag.color === "string" ? tag.color : "";
      return `<span class="tag ${tagClass(tag.color)}" data-color="${escapeHtml(color)}">${escapeHtml(tag.name)}</span>`;
    })
    .join("")}</span>`;
}

function renderDesktop(project, days, start, sourceLabel, dayWidth) {
  const count = project.tasks.length;
  const workspace = project.workspace ? ` · ${escapeHtml(project.workspace)}` : "";
  const rows = count
    ? project.tasks
        .map((task) => {
          const noDates = !task.start && !task.due;
          return `
            <div class="row">
              <div class="task-name">${escapeHtml(task.name)}${renderTags(task)}${noDates ? '<span class="badge">Sin fechas</span>' : ""}</div>
              <div>${escapeHtml(task.assignee || "Sin responsable")}</div>
              <div>${formatStart(task)}</div>
              <div>${formatDay(task.due)}</div>
              <div class="chart-cell">${renderTrack(task, days, start, false, dayWidth)}</div>
            </div>
          `;
        })
        .join("")
    : `<p class="empty">Sin tareas incompletas</p>`;

  return `
    <div class="desktop-gantt gantt">
      <div class="row head">
        <div>Tarea</div>
        <div>Responsable</div>
        <div>Inicio</div>
        <div>Entrega</div>
        <div class="chart-cell">${renderTrack({ start: null, due: null }, days, start, true, dayWidth)}</div>
      </div>
      ${rows}
    </div>
    <span class="sr-only">${sourceLabel} · ${count} tareas${workspace}</span>
  `;
}

function renderNarrow(project, days, start, dayWidth) {
  const cards = project.tasks
    .map((task) => {
      const noDates = !task.start && !task.due;
      return `
        <article class="narrow-card">
          <h3>${escapeHtml(task.name)}</h3>
          ${renderTags(task)}
          ${noDates ? '<span class="badge">Sin fechas</span>' : ""}
          <p><span>Responsable</span>${escapeHtml(task.assignee || "Sin responsable")}</p>
          <p><span>Inicio</span>${formatStart(task)}</p>
          <p><span>Entrega</span>${formatDay(task.due)}</p>
        </article>
      `;
    })
    .join("");

  const chartRows = project.tasks
    .map(
      (task) => `
        <div class="narrow-row">
          <div class="mini-name">${escapeHtml(task.name)}${renderTags(task)}</div>
          ${renderTrack(task, days, start, false, dayWidth)}
        </div>
      `
    )
    .join("");

  const empty = project.tasks.length ? "" : `<p class="empty">Sin tareas incompletas</p>`;

  return `
    <div class="narrow-gantt">
      ${cards || empty}
      ${
        project.tasks.length
          ? `<div class="narrow-chart">
              <div class="narrow-row head">
                <div class="mini-name">Día</div>
                ${renderTrack({ start: null, due: null }, days, start, true, dayWidth)}
              </div>
              ${chartRows}
            </div>`
          : ""
      }
    </div>
  `;
}

function renderBoard(board, data, fromMonth, assignee, selectedTags) {
  const projects = filterProjects(data.projects || [], fromMonth, assignee, selectedTags);
  const range = collectRange(projects.length ? projects : data.projects || [], fromMonth);
  const days = daysBetween(range.start, range.end);

  const dayWidth = days.length > 40 ? COMPACT_DAY_WIDTH : DAY_WIDTH;
  board.style.setProperty("--days", String(days.length));
  board.style.setProperty("--day", `${dayWidth}px`);

  if (!projects.length) {
    board.innerHTML = `<p class="empty">${escapeHtml(emptyFilterMessage(fromMonth, assignee, selectedTags))}</p>`;
    return;
  }

  const sourceLabel = data.sample ? "Datos de ejemplo" : "Datos de Asana";

  board.innerHTML = projects
    .map((project) => {
      const count = project.tasks.length;
      const workspace = project.workspace ? ` · ${escapeHtml(project.workspace)}` : "";
      return `
        <article class="project">
          <div class="project-head">
            <h2>${escapeHtml(project.name)}</h2>
            <p class="project-meta">${sourceLabel} · ${count} ${count === 1 ? "tarea" : "tareas"}${workspace}</p>
          </div>
          ${renderDesktop(project, days, range.start, sourceLabel, dayWidth)}
          ${renderNarrow(project, days, range.start, dayWidth)}
        </article>
      `;
    })
    .join("");
}

export default function GanttBoard() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reloadButton = root.querySelector("#reload");
    const stamp = root.querySelector("#stamp");
    const notice = root.querySelector("#notice");
    const status = root.querySelector("#status");
    const errorBox = root.querySelector("#error");
    const board = root.querySelector("#board");
    const fromMonthInput = root.querySelector("#from-month");
    const clearMonth = root.querySelector("#clear-month");
    const assigneeSelect = root.querySelector("#assignee");
    const tagOptions = root.querySelector("#tag-options");
    const tagSummary = root.querySelector("#tag-summary");
    let boardData = null;

    function currentMonth() {
      return fromMonthInput.value || "";
    }

    function currentAssignee() {
      return assigneeSelect.value || "all";
    }

    function currentTags() {
      return [...tagOptions.querySelectorAll("input[type=checkbox]:checked")].map((input) => input.value);
    }

    function tagFilterLabel(selectedTags) {
      if (!selectedTags.length) return "Todas las etiquetas";
      if (selectedTags.length === 1) return selectedTags[0];
      return `${selectedTags.length} etiquetas`;
    }

    function assigneeLabel(assignee) {
      if (!assignee || assignee === "all") return "Todas las tareas";
      if (assignee === "none") return "Tareas sin responsable";
      return assignee;
    }

    function fillAssignees(projects) {
      const previous = currentAssignee();
      const names = collectAssignees(projects);
      assigneeSelect.replaceChildren();

      const allOption = document.createElement("option");
      allOption.value = "all";
      allOption.textContent = "Todas las tareas";
      assigneeSelect.append(allOption);

      const noneOption = document.createElement("option");
      noneOption.value = "none";
      noneOption.textContent = "Tareas sin responsable";
      assigneeSelect.append(noneOption);

      for (const name of names) {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        assigneeSelect.append(option);
      }

      if (previous === "all" || previous === "none" || names.includes(previous)) {
        assigneeSelect.value = previous;
      } else {
        assigneeSelect.value = "all";
      }
    }

    function fillTags(projects) {
      const previous = new Set(currentTags());
      const tags = collectTags(projects);
      tagOptions.replaceChildren();

      if (!tags.length) {
        const empty = document.createElement("p");
        empty.className = "tag-empty";
        empty.textContent = "No hay etiquetas en los datos actuales.";
        tagOptions.append(empty);
        tagSummary.textContent = "Todas las etiquetas";
        return;
      }

      for (const tag of tags) {
        const option = document.createElement("label");
        option.className = "tag-option";

        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = tag.name;
        input.checked = previous.has(tag.name);

        const chip = document.createElement("span");
        chip.className = `tag ${tagClass(tag.color)}`;
        chip.dataset.color = tag.color || "";
        chip.textContent = tag.name;

        option.append(input, chip);
        tagOptions.append(option);
      }

      tagSummary.textContent = tagFilterLabel(currentTags());
    }

    function showBoard() {
      if (!boardData) return;
      const fromMonth = currentMonth();
      const assignee = currentAssignee();
      const selectedTags = currentTags();
      const projects = filterProjects(boardData.projects || [], fromMonth, assignee, selectedTags);
      const count = projects.length;
      const taskCount = projects.reduce((sum, project) => sum + project.tasks.length, 0);
      const rangeText = fromMonth
        ? `Desde ${fromMonth} en adelante`
        : "Todos los meses con tareas";
      tagSummary.textContent = tagFilterLabel(selectedTags);
      status.hidden = false;
      status.textContent = `${count} ${count === 1 ? "proyecto" : "proyectos"} · ${taskCount} ${taskCount === 1 ? "tarea" : "tareas"} · ${rangeText} · ${assigneeLabel(assignee)} · ${tagFilterLabel(selectedTags)}. El Gantt muestra todos los meses del rango. Sin fecha de entrega no se dibuja la barra.`;
      renderBoard(board, boardData, fromMonth, assignee, selectedTags);
      board.hidden = false;
    }

    async function loadBoard() {
      reloadButton.disabled = true;
      status.hidden = false;
      status.textContent = "Cargando el tablero…";
      errorBox.hidden = true;
      notice.hidden = true;

      try {
        const response = await fetch("/api/tablero", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "No se pudieron cargar los datos.");
        }

        stamp.textContent = formatStamp(data.fetchedAt);
        if (data.notice) {
          notice.hidden = false;
          notice.textContent = data.notice;
        }

        boardData = data;
        fillAssignees(boardData.projects || []);
        fillTags(boardData.projects || []);
        showBoard();
      } catch (error) {
        board.hidden = true;
        status.hidden = true;
        errorBox.hidden = false;
        errorBox.textContent = error.message || "No se pudieron cargar los datos.";
        stamp.textContent = "No se pudo completar la lectura";
      } finally {
        reloadButton.disabled = false;
      }
    }

    const onMonth = () => showBoard();
    const onAssignee = () => showBoard();
    const onTags = () => showBoard();
    const onClear = () => {
      fromMonthInput.value = "";
      showBoard();
    };

    reloadButton.addEventListener("click", loadBoard);
    fromMonthInput.addEventListener("change", onMonth);
    assigneeSelect.addEventListener("change", onAssignee);
    tagOptions.addEventListener("change", onTags);
    clearMonth.addEventListener("click", onClear);
    loadBoard();

    return () => {
      reloadButton.removeEventListener("click", loadBoard);
      fromMonthInput.removeEventListener("change", onMonth);
      assigneeSelect.removeEventListener("change", onAssignee);
      tagOptions.removeEventListener("change", onTags);
      clearMonth.removeEventListener("click", onClear);
    };
  }, []);

  return (
    <div ref={rootRef}>
      <header className="top">
        <div className="brand">
          <p className="eyebrow">Fuera de Asana</p>
          <h1>Tablero Gantt</h1>
          <p className="lede">
            Proyectos con sus tareas, fechas de inicio y de entrega, y el responsable de cada una.
          </p>
        </div>
        <div className="actions">
          <button type="button" id="reload">
            Volver a pedir los datos actuales
          </button>
          <p className="stamp" id="stamp">
            Cargando…
          </p>
        </div>
      </header>

      <div className="filters">
        <label>
          Desde el mes
          <input id="from-month" type="month" />
        </label>
        <button type="button" id="clear-month">
          Ver todos los meses
        </button>
        <label>
          Responsable
          <select id="assignee" defaultValue="all">
            <option value="all">Todas las tareas</option>
            <option value="none">Tareas sin responsable</option>
          </select>
        </label>
        <div className="tag-filter">
          <span>Etiquetas</span>
          <details id="tag-filter">
            <summary id="tag-summary">Todas las etiquetas</summary>
            <div id="tag-options" className="tag-options" />
          </details>
        </div>
        <p>Daniel, elegí un mes, un responsable, etiquetas, o varios a la vez. Si no elegís etiquetas, se ven todas las tareas. Si elegís una o más, se muestra una tarea cuando tiene al menos una de esas etiquetas. Los responsables y las etiquetas salen de los datos actuales. El mes muestra las tareas que llegan a ese mes o siguen después. El Gantt abre todos los meses del rango. No se muestran los proyectos en espera, finalizados o descartados. Si un proyecto no tiene estado, sigue visible.</p>
      </div>

      <p className="notice" id="notice" hidden />
      <p className="status" id="status">
        Cargando el tablero…
      </p>
      <p className="error" id="error" hidden />
      <main id="board" hidden />
    </div>
  );
}
