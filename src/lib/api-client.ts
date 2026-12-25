import type {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios'
import axios from 'axios'

// Same-origin by default, so it works on any host and port.
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api'

export type ApiResponse<T> = {
  ok: boolean
  status: number
  message: string
  data: T
}

export class ApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const createApiError = (message: string, status?: number) =>
  new ApiError(message, status)

export const toApiError = (error: unknown, fallback: string) => {
  if (error instanceof ApiError) return error
  if (axios.isAxiosError(error)) {
    return new ApiError(error.message || fallback, error.response?.status)
  }
  return new ApiError(fallback)
}

export class ApiClient {
  private readonly http: AxiosInstance

  constructor(baseURL: string) {
    this.http = axios.create({ baseURL })

    // The session is better-auth's httpOnly cookie, so every request must send cookies.
    this.http.interceptors.request.use((config) => {
      config.withCredentials = true
      return config
    })

    // HTTP errors resolve instead of throwing; callers check `ok` and surface the server's `message`.
    this.http.interceptors.response.use(
      (response) => response,
      (error: AxiosError) =>
        error.response ? error.response : Promise.reject(error),
    )
  }

  client() {
    return this
  }

  async request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
    return ApiClient.toApiResponse<T>(await this.http.request(config))
  }

  get<T>(url: string, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'GET', url })
  }

  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'POST', url, data })
  }

  put<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'PUT', url, data })
  }

  patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'PATCH', url, data })
  }

  delete<T>(url: string, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'DELETE', url })
  }

  head<T>(url: string, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'HEAD', url })
  }

  options<T>(url: string, config?: AxiosRequestConfig) {
    return this.request<T>({ ...config, method: 'OPTIONS', url })
  }

  private static toApiResponse<T>(response: AxiosResponse): ApiResponse<T> {
    const body = response.data as { message?: string } | undefined
    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      message: body?.message ?? `HTTP error! status: ${response.status}`,
      data: response.data as T,
    }
  }
}

export const apiClient = new ApiClient(API_BASE_URL)
