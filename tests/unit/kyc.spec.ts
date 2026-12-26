import { describe, expect, it } from 'vitest'
import { buildSellerDocumentUrl, normalizeKycState } from '../../app/utils/kyc'

describe('KYC progress and private document helpers', () => {
  it('parses none, pending, approved, and rejected states with rejection reason', () => {
    expect(normalizeKycState({
      optional_steps: [
        { id: 'kyc_verification', completed: false, status: 'pending' }
      ],
      seller_id: 42
    })).toEqual({
      status: 'pending',
      rejectionReason: null,
      sellerId: 42
    })

    expect(normalizeKycState({
      optional_steps: [
        {
          id: 'kyc_verification',
          completed: false,
          status: 'rejected',
          rejection_reason: 'ID image is blurry'
        }
      ],
      seller: { id: 77 }
    })).toEqual({
      status: 'rejected',
      rejectionReason: 'ID image is blurry',
      sellerId: 77
    })

    expect(normalizeKycState({
      optional_steps: [
        { id: 'kyc_verification', completed: true, status: 'approved' }
      ]
    }, 9)).toEqual({
      status: 'approved',
      rejectionReason: null,
      sellerId: 9
    })

    expect(normalizeKycState({
      completed_steps: ['kyc_verification'],
      optional_steps: [{ id: 'kyc_verification', completed: true }]
    })).toEqual({
      status: 'approved',
      rejectionReason: null,
      sellerId: null
    })

    expect(normalizeKycState(null, 15)).toEqual({
      status: 'none',
      rejectionReason: null,
      sellerId: 15
    })
  })

  it('builds authorized private KYC document URLs instead of /storage paths', () => {
    expect(buildSellerDocumentUrl(42)).toBe('/api/sellers/42/document')
    expect(buildSellerDocumentUrl('seller-9/id')).toBe('/api/sellers/seller-9%2Fid/document')
  })
})
