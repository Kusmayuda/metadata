import type { MetadataStudioApi } from '../shared/assets'

declare global {
  interface Window {
    metadataStudio: MetadataStudioApi
  }
}

export {}
