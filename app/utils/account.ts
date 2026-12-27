const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif']
const MAX_AVATAR_BYTES = 2 * 1024 * 1024

export function validateProfilePictureFile(file: Pick<File, 'type' | 'size'> | null | undefined): string | null {
  if (!file) {
    return 'Please select an image file.'
  }
  if (file.type && !ALLOWED_AVATAR_TYPES.includes(file.type.toLowerCase())) {
    return 'Profile picture must be a JPEG, PNG, or GIF image.'
  }
  if (typeof file.size === 'number' && file.size > MAX_AVATAR_BYTES) {
    return 'Profile picture must not exceed 2 MB.'
  }
  return null
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export function extractAccountApiError(err: any, fallback: string): {
  message: string
  fieldErrors: Record<string, string>
} {
  const data = err?.data || {}
  const rawErrors = data?.errors && typeof data.errors === 'object'
    ? data.errors
    : (data?.message && typeof data.message === 'object' ? data.message : null)

  const fieldErrors: Record<string, string> = {}
  if (rawErrors) {
    for (const [key, value] of Object.entries(rawErrors)) {
      fieldErrors[key] = Array.isArray(value) ? String(value[0] || '') : String(value || '')
    }
  }

  const firstFieldMessage = Object.values(fieldErrors).find(Boolean)
  const rawMessage = typeof data?.message === 'string'
    ? data.message
    : (typeof err?.message === 'string' ? err.message : '')

  return {
    message: firstFieldMessage || rawMessage || fallback,
    fieldErrors
  }
}
