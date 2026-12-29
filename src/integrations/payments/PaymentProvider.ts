/**
 * Future integration boundary (INACTIVE IN MVP).
 * Sensitive card data (PAN/CVV) is NEVER stored in our database.
 */
export interface PaymentProvider {
  readonly providerId: string
  createHostedCheckoutSession(params: {
    organizationId: string
    workOrderId: string
    amountMinor: number
    currency: 'TRY'
  }): Promise<{ redirectUrl: string; sessionId: string }>
}
