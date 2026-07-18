import { apiForm } from './client'
import type { RecognizeResult } from './types'

export function recognizeFace(imageBlob: Blob): Promise<RecognizeResult> {
  const form = new FormData()
  form.append('image', imageBlob, 'frame.jpg')
  return apiForm<RecognizeResult>('POST', '/api/recognize', form)
}
