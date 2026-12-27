import { describe, expect, it } from 'vitest'
import {
  extractAccountApiError,
  isValidEmailAddress,
  validateProfilePictureFile
} from '../../app/utils/account'

describe('account settings helpers', () => {
  it('validates avatar image MIME type and 2 MB limit', () => {
    expect(validateProfilePictureFile(null)).toBe('Please select an image file.')
    expect(validateProfilePictureFile({ type: 'application/pdf', size: 1024 })).toBe(
      'Profile picture must be a JPEG, PNG, or GIF image.'
    )
    expect(validateProfilePictureFile({ type: 'image/png', size: 3 * 1024 * 1024 })).toBe(
      'Profile picture must not exceed 2 MB.'
    )
    expect(validateProfilePictureFile({ type: 'image/jpeg', size: 512 * 1024 })).toBeNull()
  })

  it('validates email format and extracts 422 field errors', () => {
    expect(isValidEmailAddress('user@example.com')).toBe(true)
    expect(isValidEmailAddress('bad-email')).toBe(false)

    expect(extractAccountApiError({
      data: {
        message: 'Validation failed',
        errors: {
          username: ['The username has already been taken.']
        }
      }
    }, 'Fallback')).toEqual({
      message: 'The username has already been taken.',
      fieldErrors: {
        username: 'The username has already been taken.'
      }
    })
  })
})
