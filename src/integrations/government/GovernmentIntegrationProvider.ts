/**
 * Future integration boundary for official/government APIs (INACTIVE IN MVP).
 */
export interface GovernmentIntegrationProvider {
  readonly providerId: string
  checkVehicleStatus(plateNormalized: string): Promise<{ supported: boolean }>
}
