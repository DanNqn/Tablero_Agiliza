"use client";

import { useEffect, useRef } from "react";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DAY_WIDTH = 28;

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

function collectRange(projects) {
  const today = todayKey();
  let min = today;
  let max = today;

  for (const project of projects) {
    for (const task of project.tasks || []) {
      for (const key of [task.start, task.due]) {
        if (!key) continue;
        if (key < min) min = key;
        if (key > max) max = key;
      }
    }
  }

  const startMonth = `${min.slice(0, 7)}-01`;
  const maxDate = parseDay(max);
  const endMonth = new Date(Date.UTC(maxDate.getUTCFullYear(), maxDate.getUTCMonth() + 1, 0))
    .toISOString()
    .slice(0, 10);

  return {
    start: startMonth < addDays(min, -2) ? startMonth : addDays(min, -2),
    end: endMonth > addDays(max, 2) ? endMonth : addDays(max, 2),
  };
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

function renderDays(days, withNumbers) {
  const today = todayKey();
  return days
    .map((day) => {
      const label = withNumbers ? String(parseDay(day).getUTCDate()) : "";
      return `<div class="${dayClass(day, today)}">${label}</div>`;
    })
    .join("");
}

function renderMark(task, start) {
  const from = task.start;
  const to = task.due;
  if (!from && !to) return "";
  if (from && to) {
    const leftDay = from < to ? from : to;
    const rightDay = from < to ? to : from;
    const left = offsetOf(leftDay, start);
    const span = offsetOf(rightDay, start) - left + 1;
    return `<div class="bar" style="left:${left * DAY_WIDTH + 4}px;width:${Math.max(16, span * DAY_WIDTH - 8)}px"></div>`;
  }
  const day = from || to;
  const left = offsetOf(day, start);
  const kind = to && !from ? "due" : "start";
  return `<div class="mark ${kind}" style="left:${left * DAY_WIDTH + 6}px;width:16px"></div>`;
}

function renderTrack(task, days, start, withNumbers) {
  const first = parseDay(days[0]);
  const month = `${MONTHS[first.getUTCMonth()]} ${String(first.getUTCFullYear()).slice(2)}`;
  return `
    <div class="track">
      ${withNumbers ? `<div class="month">${month}</div>` : ""}
      <div class="days">${renderDays(days, withNumbers)}</div>
      ${withNumbers ? "" : renderMark(task, start)}
    </div>
  `;
}

function renderDesktop(project, days, start, sourceLabel) {
  const count = project.tasks.length;
  const workspace = project.workspace ? ` · ${escapeHtml(project.workspace)}` : "";
  const rows = count
    ? project.tasks
        .map((task) => {
          const noDates = !task.start && !task.due;
          return `
            <div class="row">
              <div class="task-name">${escapeHtml(task.name)}${noDates ? '<span class="badge">Sin fechas</span>' : ""}</div>
              <div>${escapeHtml(task.assignee || "Sin responsable")}</div>
              <div>${formatDay(task.start)}</div>
              <div>${formatDay(task.due)}</div>
              <div class="chart-cell">${renderTrack(task, days, start, false)}</div>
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
        <div class="chart-cell">${renderTrack({ start: null, due: null }, days, start, true)}</div>
      </div>
      ${rows}
    </div>
    <span class="sr-only">${sourceLabel} · ${count} tareas${workspace}</span>
  `;
}

function renderNarrow(project, days, start) {
  const cards = project.tasks
    .map((task) => {
      const noDates = !task.start && !task.due;
      return `
        <article class="narrow-card">
          <h3>${escapeHtml(task.name)}</h3>
          ${noDates ? '<span class="badge">Sin fechas</span>' : ""}
          <p><span>Responsable</span>${escapeHtml(task.assignee || "Sin responsable")}</p>
          <p><span>Inicio</span>${formatDay(task.start)}</p>
          <p><span>Entrega</span>${formatDay(task.due)}</p>
        </article>
      `;
    })
    .join("");

  const chartRows = project.tasks
    .map(
      (task) => `
        <div class="narrow-row">
          <div class="mini-name">${escapeHtml(task.name)}</div>
          ${renderTrack(task, days, start, false)}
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
                ${renderTrack({ start: null, due: null }, days, start, true)}
              </div>
              ${chartRows}
            </div>`
          : ""
      }
    </div>
  `;
}

function renderBoard(board, data) {
  const projects = data.projects || [];
  const range = collectRange(projects);
  const days = daysBetween(range.start, range.end);

  board.style.setProperty("--days", String(days.length));
  board.style.setProperty("--day", `${DAY_WIDTH}px`);

  if (!projects.length) {
    board.innerHTML = `<p class="empty">No hay proyectos para mostrar.</p>`;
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
          ${renderDesktop(project, days, range.start, sourceLabel)}
          ${renderNarrow(project, days, range.start)}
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

        const count = (data.projects || []).length;
        status.textContent = `${count} ${count === 1 ? "proyecto" : "proyectos"} · Se muestran las tareas incompletas. Las tareas sin fecha quedan visibles y no se les inventa un día.`;
        renderBoard(board, data);
        board.hidden = false;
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

    reloadButton.addEventListener("click", loadBoard);
    loadBoard();

    return () => {
      reloadButton.removeEventListener("click", loadBoard);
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

      <p className="notice" id="notice" hidden />
      <p className="status" id="status">
        Cargando el tablero…
      </p>
      <p className="error" id="error" hidden />
      <main id="board" hidden />
    </div>
  );
}
