export interface MediaStorageProvider {
  readonly providerName: 'mock' | 'supabase' | 'r2'
  uploadObject(params: {
    path: string
    file: Blob
    contentType: string
    onProgress?: (percent: number) => void
  }): Promise<{ path: string; sizeBytes: number }>
  getSignedReadUrl(path: string, expiresInSeconds: number): Promise<string>
  deleteObject(path: string): Promise<void>
}
