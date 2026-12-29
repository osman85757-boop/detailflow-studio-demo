/**
 * Future integration boundary for e-Fatura / e-Arşiv (INACTIVE IN MVP).
 */
export interface DocumentProvider {
  readonly providerId: string
  issueElectronicDocument(params: {
    organizationId: string
    workOrderId: string
    documentType: 'e_archive' | 'e_invoice'
  }): Promise<{ documentId: string; status: 'queued' | 'issued' }>
}
