import type { Todo } from './types';
import { API_BASE_URL } from './env';

const BASE = `${API_BASE_URL}/todos`;

export async function fetchTodos(): Promise<Todo[]> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error('Impossible de récupérer les tâches');
  return res.json();
}

export async function createTodo(title: string): Promise<Todo> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error('Impossible de créer la tâche');
  return res.json();
}

export async function toggleTodo(id: string, completed: boolean): Promise<Todo> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed }),
  });
  if (!res.ok) throw new Error('Impossible de modifier la tâche');
  return res.json();
}

export async function deleteTodo(id: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer la tâche');
}

export async function exportTodos(): Promise<{ url: string }> {
  const res = await fetch(`${API_BASE_URL}/export`, { method: 'POST' });
  if (!res.ok) throw new Error('Impossible d\'exporter les tâches');
  return res.json();
}
