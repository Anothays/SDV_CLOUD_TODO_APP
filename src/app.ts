import { createTodo, deleteTodo, exportTodos, fetchTodos, toggleTodo } from './api';
import type { Filter, Todo } from './types';

interface AppState {
  todos: Todo[];
  filter: Filter;
  loading: boolean;
  error: string | null;
}

const state: AppState = {
  todos: [],
  filter: 'all',
  loading: false,
  error: null,
};

let root: HTMLElement;

// ─── State helpers ─────────────────────────────────────────────────────────────

function filteredTodos(): Todo[] {
  if (state.filter === 'active') return state.todos.filter((t) => !t.completed);
  if (state.filter === 'completed') return state.todos.filter((t) => t.completed);
  return state.todos;
}

function activeCount(): number {
  return state.todos.filter((t) => !t.completed).length;
}

// ─── Render ────────────────────────────────────────────────────────────────────

function render(): void {
  root.innerHTML = `
    <div class="todo-wrapper">
      <header class="todo-header">
        <h1 class="todo-title">Mes tâches</h1>
        <p class="todo-subtitle">Gérez vos tâches simplement</p>
      </header>

      <form class="todo-form" id="todo-form">
        <input
          class="todo-input"
          id="todo-input"
          type="text"
          placeholder="Ajouter une nouvelle tâche…"
          autocomplete="off"
          maxlength="200"
        />
        <button class="btn btn-primary" type="submit">Ajouter</button>
      </form>

      ${state.error ? `<div class="todo-error">${state.error}</div>` : ''}

      ${state.todos.length > 0 ? renderFilters() : ''}

      <ul class="todo-list" id="todo-list">
        ${state.loading ? renderSkeleton() : renderTodos()}
      </ul>

      ${state.todos.length > 0 ? renderFooter() : ''}
    </div>
  `;


  bindEvents();
}

function renderFilters(): string {
  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'Toutes' },
    { key: 'active', label: 'En cours' },
    { key: 'completed', label: 'Terminées' },
  ];
  return `
    <nav class="todo-filters">
      ${filters
      .map(
        (f) => `
        <button
          class="filter-btn ${state.filter === f.key ? 'active' : ''}"
          data-filter="${f.key}"
        >${f.label}</button>
      `
      )
      .join('')}
    </nav>
  `;
}

function renderTodos(): string {
  const list = filteredTodos();
  if (list.length === 0) {
    const emptyMsg =
      state.filter === 'completed'
        ? 'Aucune tâche terminée.'
        : state.filter === 'active'
          ? 'Toutes les tâches sont terminées !'
          : 'Aucune tâche pour l\'instant.';
    return `<li class="todo-empty">${emptyMsg}</li>`;
  }
  return list.map(renderTodoItem).join('');
}

function renderTodoItem(todo: Todo): string {
  return `
    <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
      <button
        class="todo-toggle"
        data-action="toggle"
        data-id="${todo.id}"
        aria-label="${todo.completed ? 'Marquer comme non terminée' : 'Marquer comme terminée'}"
        title="${todo.completed ? 'Marquer comme non terminée' : 'Marquer comme terminée'}"
      >
        <span class="todo-checkbox">
          ${todo.completed ? checkIcon() : ''}
        </span>
      </button>
      <span class="todo-text">${escapeHtml(todo.title)}</span>
      <button
        class="todo-delete"
        data-action="delete"
        data-id="${todo.id}"
        aria-label="Supprimer la tâche"
        title="Supprimer"
      >
        ${trashIcon()}
      </button>
    </li>
  `;
}

function renderFooter(): string {
  const count = activeCount();
  return `
    <footer class="todo-footer">
      <span class="todo-count">
        ${count} tâche${count !== 1 ? 's' : ''} restante${count !== 1 ? 's' : ''}
      </span>
      <button class="btn btn-secondary" id="export-btn">Exporter JSON</button>
    </footer>
  `;
}

function renderSkeleton(): string {
  return Array.from({ length: 3 })
    .map(
      () => `
      <li class="todo-item skeleton">
        <span class="skeleton-box" style="width:24px;height:24px;border-radius:50%"></span>
        <span class="skeleton-box" style="flex:1;height:16px;border-radius:4px"></span>
      </li>
    `
    )
    .join('');
}

// ─── Events ────────────────────────────────────────────────────────────────────

function bindEvents(): void {
  const form = document.getElementById('todo-form') as HTMLFormElement | null;
  form?.addEventListener('submit', handleAdd);

  document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter as Filter;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { action, id } = btn.dataset as { action: string; id: string };
      if (action === 'toggle') handleToggle(id);
      if (action === 'delete') handleDelete(id);
    });
  });

  document.getElementById('export-btn')?.addEventListener('click', handleExport);
}

async function handleAdd(e: Event): Promise<void> {
  e.preventDefault();
  const input = document.getElementById('todo-input') as HTMLInputElement;
  const title = input.value.trim();
  if (!title) return;

  state.error = null;
  input.value = '';
  input.disabled = true;

  try {
    const todo = await createTodo(title);
    state.todos.unshift(todo);
  } catch {
    state.error = 'Erreur lors de la création de la tâche.';
  } finally {
    input.disabled = false;
    render();
    document.getElementById('todo-input')?.focus();
  }
}

async function handleToggle(id: string): Promise<void> {
  const todo = state.todos.find((t) => t.id === id);
  if (!todo) return;

  const prev = todo.completed;
  todo.completed = !prev;
  render();

  try {
    const updated = await toggleTodo(id, todo.completed);
    const idx = state.todos.findIndex((t) => t.id === id);
    if (idx !== -1) state.todos[idx] = updated;
  } catch {
    const t = state.todos.find((t) => t.id === id);
    if (t) t.completed = prev;
    state.error = 'Erreur lors de la modification de la tâche.';
    render();
  }
}

async function handleExport(): Promise<void> {
  const btn = document.getElementById('export-btn') as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = 'Export en cours…';

  try {
    const { url } = await exportTodos();
    window.open(url, '_blank');
  } catch {
    state.error = 'Erreur lors de l\'export.';
    render();
  } finally {
    btn.disabled = false;
    btn.textContent = 'Exporter JSON';
  }
}

async function handleDelete(id: string): Promise<void> {
  const prev = [...state.todos];
  state.todos = state.todos.filter((t) => t.id !== id);
  render();

  try {
    await deleteTodo(id);
  } catch {
    state.todos = prev;
    state.error = 'Erreur lors de la suppression de la tâche.';
    render();
  }
}

// ─── Icons ─────────────────────────────────────────────────────────────────────

function checkIcon(): string {
  return `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M2 7L5.5 10.5L12 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function trashIcon(): string {
  return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 4h12M5 4V2.5A.5.5 0 0 1 5.5 2h5a.5.5 0 0 1 .5.5V4M6 7v5M10 7v5M3 4l1 9.5A.5.5 0 0 0 4.5 14h7a.5.5 0 0 0 .5-.5L13 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

// ─── Utils ─────────────────────────────────────────────────────────────────────

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Init ──────────────────────────────────────────────────────────────────────

export async function initApp(container: HTMLElement): Promise<void> {
  root = container;
  state.loading = true;
  render();

  try {
    state.todos = await fetchTodos();
  } catch {
    state.error = 'Impossible de charger les tâches. Vérifiez que le serveur est démarré.';
  } finally {
    state.loading = false;
    render();
  }
}
