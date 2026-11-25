import { UserReviewEntry } from '../types/cinema';

/**
 * Lightweight API client for the Python (FastAPI / stdlib) + SQLite backend.
 * Probes /api/health once so static Vite dev mode works seamlessly via localStorage
 * without noisy failed requests.
 */
let backendChecked = false;
let backendAvailable = false;

async function hasPythonBackend(): Promise<boolean> {
  if (backendChecked) return backendAvailable;
  backendChecked = true;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 900);
    const res = await fetch('/api/health', { signal: controller.signal });
    window.clearTimeout(timer);
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as { status?: string };
      backendAvailable = data.status === 'ok';
    }
  } catch {
    backendAvailable = false;
  }
  return backendAvailable;
}

export async function fetchPersistedReviews(): Promise<Record<string, UserReviewEntry> | null> {
  if (!(await hasPythonBackend())) return null;
  try {
    const res = await fetch('/api/reviews');
    if (!res.ok) return null;
    return (await res.json()) as Record<string, UserReviewEntry>;
  } catch {
    return null;
  }
}

export async function persistReviewToBackend(entry: UserReviewEntry): Promise<void> {
  if (!(await hasPythonBackend())) return;
  try {
    await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        work_id: entry.workId,
        rating: entry.rating,
        note: entry.note,
      }),
    });
  } catch {
    // Fallback remains safely stored in localStorage
  }
}

export async function fetchPersistedAlerts(): Promise<string[] | null> {
  if (!(await hasPythonBackend())) return null;
  try {
    const res = await fetch('/api/alerts');
    if (!res.ok) return null;
    return (await res.json()) as string[];
  } catch {
    return null;
  }
}

export async function toggleAlertInBackend(workId: string): Promise<void> {
  if (!(await hasPythonBackend())) return;
  try {
    await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ work_id: workId }),
    });
  } catch {
    // Fallback remains safely stored in localStorage
  }
}
