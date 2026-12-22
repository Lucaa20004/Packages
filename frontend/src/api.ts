/** Talks to the backend. All URLs are relative (/api/...); Vite forwards them to the backend. */

export interface City {
  id: number
  name: string
  /** How many packages start or end in this city. */
  packageCount: number
}

export interface Route {
  id: number
  name: string
  sample: boolean
  cities: City[]
  packageCount: number
  /** When searching by city: the cities that matched. */
  matchedCityIds: number[]
}

export interface Package {
  id: number
  code: string
  customerName: string
  phone: string
  routeId: number
  routeName: string
  fromCityId: number
  fromCity: string
  toCityId: number
  toCity: string
  /** Decimal as text with a dot, e.g. "85.50". */
  price: string
  weightKg: string | null
  createdAt: string
  sample: boolean
}

export interface PackageList {
  items: Package[]
  total: number
}

export interface PackageInput {
  customerName: string
  phone: string
  routeId: number | null
  fromCityId: number | null
  toCityId: number | null
  /** Exactly as typed, comma or dot. */
  price: string
  weightKg: string
}

export interface RouteInput {
  name: string
  cities: { id: number | null; name: string }[]
}

export interface AuthState {
  authenticated: boolean
  /** false only when running locally without a login. */
  authRequired: boolean
}

export interface SampleCounts {
  routes: number
  packages: number
}

/** An error to show to the user. `code` is a message key under "errors." in the language files. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly params: Record<string, string | number>
  readonly fieldErrors: Record<string, string>

  constructor(
    status: number,
    code: string,
    params: Record<string, string | number> = {},
    fieldErrors: Record<string, string> = {},
  ) {
    super(code)
    this.status = status
    this.code = code
    this.params = params
    this.fieldErrors = fieldErrors
  }
}

/** Called when the backend says the login is missing or has expired. */
let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network')
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }

  if (!response.ok) {
    const error = json as { error?: string; params?: Record<string, string | number>; fieldErrors?: Record<string, string> } | null
    if (error?.error) {
      if (response.status === 401 && error.error === 'auth.required' && !url.startsWith('/api/auth/')) {
        onUnauthorized?.()
      }
      throw new ApiError(response.status, error.error, error.params ?? {}, error.fieldErrors ?? {})
    }
    // No JSON body: the dev server could not reach the backend.
    throw new ApiError(response.status, response.status >= 500 ? 'network' : 'unknown')
  }
  return json as T
}

function query(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  me: () => request<AuthState>('GET', '/api/auth/me'),
  login: (password: string) => request<void>('POST', '/api/auth/login', { password }),
  logout: () => request<void>('POST', '/api/auth/logout'),

  listPackages: (q: string, routeId: number | null) =>
    request<PackageList>('GET', `/api/packages${query({ q, routeId })}`),
  getPackage: (id: number) => request<Package>('GET', `/api/packages/${id}`),
  createPackage: (input: PackageInput) => request<Package>('POST', '/api/packages', input),
  updatePackage: (id: number, input: PackageInput) => request<Package>('PUT', `/api/packages/${id}`, input),
  deletePackage: (id: number) => request<void>('DELETE', `/api/packages/${id}`),

  listRoutes: (city?: string) => request<Route[]>('GET', `/api/routes${query({ city })}`),
  createRoute: (input: RouteInput) => request<Route>('POST', '/api/routes', input),
  updateRoute: (id: number, input: RouteInput) => request<Route>('PUT', `/api/routes/${id}`, input),
  deleteRoute: (id: number) => request<void>('DELETE', `/api/routes/${id}`),

  sampleCounts: () => request<SampleCounts>('GET', '/api/samples'),
  removeSamples: () => request<SampleCounts>('DELETE', '/api/samples'),
}

/** Turns any error into a message key + params for t(). */
export function errorMessage(error: unknown): { key: string; params?: Record<string, string | number> } {
  if (error instanceof ApiError) return { key: `errors.${error.code}`, params: error.params }
  return { key: 'errors.unknown' }
}
