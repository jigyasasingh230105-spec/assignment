export const API_BASE: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:9000'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Turn a backend photo path (/uploads/xyz.jpg) into a full URL. */
export function photoUrl(path: string): string {
  return path.startsWith('http') ? path : `${API_BASE}${path}`
}

async function parseError(res: Response): Promise<never> {
  let message = `Request failed (${res.status})`
  try {
    const body = await res.json()
    if (typeof body.detail === 'string') message = body.detail
  } catch {
    // keep the generic message
  }
  throw new ApiError(res.status, message)
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`)
  if (!res.ok) await parseError(res)
  return res.json()
}

export async function apiJson<T>(
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) await parseError(res)
  return res.json()
}

export async function apiForm<T>(
  method: 'POST' | 'PUT',
  path: string,
  form: FormData,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { method, body: form })
  if (!res.ok) await parseError(res)
  return res.json()
}
