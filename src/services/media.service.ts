import { api } from './api';

export interface UploadUrlRequest {
  scope: 'user' | 'employee';
  entityId?: number;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export interface UploadUrlResponse {
  uploadUrl: string;
  finalUrl: string;
}

export const mediaService = {
  async getUploadUrl(request: UploadUrlRequest): Promise<UploadUrlResponse> {
    const response = await api.post<UploadUrlResponse>('/media/upload-url', request);
    return response.data;
  },

  async uploadToPresignedUrl(uploadUrl: string, file: File, contentType: string): Promise<void> {
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': contentType },
    });
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }
  },
};
