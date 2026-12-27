export type KycStatus = 'none' | 'pending' | 'approved' | 'rejected'

export interface KycState {
  status: KycStatus
  rejectionReason: string | null
  sellerId: string | number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeStatus(rawStatus: unknown, isCompleted: boolean): KycStatus {
  const value = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : ''
  if (value === 'pending' || value === 'approved' || value === 'rejected' || value === 'none') {
    return value
  }
  return isCompleted ? 'approved' : 'none'
}

/**
 * Extracts KYC review state (none | pending | approved | rejected) and seller ID from progress payloads.
 */
export function normalizeKycState(progress: unknown, fallbackSellerId?: string | number | null): KycState {
  if (!isRecord(progress)) {
    return {
      status: 'none',
      rejectionReason: null,
      sellerId: fallbackSellerId ?? null
    }
  }

  const optionalSteps = Array.isArray(progress.optional_steps) ? progress.optional_steps : []
  const kycStep = optionalSteps.find(step => isRecord(step) && step.id === 'kyc_verification')
  const completedSteps = Array.isArray(progress.completed_steps) ? progress.completed_steps : []
  const isCompleted = Boolean(
    (isRecord(kycStep) && kycStep.completed) || completedSteps.includes('kyc_verification')
  )

  const status = normalizeStatus(
    isRecord(kycStep) ? kycStep.status : progress.kyc_status,
    isCompleted
  )

  const rawReason = isRecord(kycStep)
    ? kycStep.rejection_reason
    : progress.kyc_rejection_reason
  const rejectionReason = typeof rawReason === 'string' && rawReason.trim() !== ''
    ? rawReason.trim()
    : null

  const sellerRecord = isRecord(progress.seller) ? progress.seller : null
  const stepSellerId = isRecord(kycStep) ? kycStep.seller_id : undefined
  const resolvedSellerId = progress.seller_id ?? sellerRecord?.id ?? stepSellerId ?? fallbackSellerId ?? null

  return {
    status,
    rejectionReason,
    sellerId: typeof resolvedSellerId === 'string' || typeof resolvedSellerId === 'number'
      ? resolvedSellerId
      : null
  }
}

/**
 * Returns the authorized backend route for a seller's private KYC document.
 */
export function buildSellerDocumentUrl(sellerId: string | number): string {
  return `/api/sellers/${encodeURIComponent(String(sellerId))}/document`
}

/**
 * Fetches a seller's private KYC document with credentials instead of linking directly to /storage.
 */
export async function fetchPrivateSellerDocumentBlob(sellerId: string | number): Promise<{ blob: Blob; contentType: string }> {
  const response = await fetch(buildSellerDocumentUrl(sellerId), {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: '*/*',
      'X-Requested-With': 'XMLHttpRequest'
    }
  })

  if (!response.ok) {
    let message = 'Unable to load verification document.'
    try {
      const payload = await response.json()
      if (payload?.message) {
        message = String(payload.message)
      }
    } catch {
      // Ignore non-JSON error responses (e.g. plain 403/404 bodies)
    }
    throw new Error(message)
  }

  const blob = await response.blob()
  const contentType = response.headers.get('content-type') || blob.type || ''
  return { blob, contentType }
}
