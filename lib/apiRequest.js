export const API_REQUEST_TIMEOUT_MS = 20000

export const getApiErrorMessage = (error, fallback = 'Request failed.') => {
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'Request timed out. Please try again.'
  }

  return error?.response?.data?.message || error?.message || fallback
}
