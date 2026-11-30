import { api } from '@/lib/axios';
import { ApiResponse } from '@/types/common';
import {
  storageSummarySchema,
  storageBreakdownSchema,
  storageFileItemSchema,
  type StorageSummary,
  type StorageBreakdown,
  type StorageFileItem,
  type StorageFilesFilter,
} from '../schemas/storage.schema';

export async function getStorageSummary(): Promise<StorageSummary> {
  const { data } = await api.get<ApiResponse<StorageSummary>>('/storage/summary');
  return storageSummarySchema.parse(data.data);
}

export async function getStorageBreakdown(): Promise<StorageBreakdown> {
  const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/storage/breakdown');
  const raw = data.data;
  return storageBreakdownSchema.parse({
    byFileType: Array.isArray(raw.byFileType) ? raw.byFileType : [],
    byCourse: Array.isArray(raw.byCourse) ? raw.byCourse : [],
  });
}

function formatBytesFallback(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export async function getStorageFiles(
  filters?: StorageFilesFilter
): Promise<StorageFileItem[]> {
  const { data } = await api.get<ApiResponse<unknown>>('/storage/files', {
    params: filters,
  });
  const raw = data?.data ?? data;
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? (raw as { content?: unknown[]; items?: unknown[]; files?: unknown[] }).content ??
        (raw as { items?: unknown[] }).items ??
        (raw as { files?: unknown[] }).files ??
        []
      : [];

  return list.map((entry, idx) => {
    const rec = entry as Record<string, unknown>;
    const sizeBytes = Number(rec.sizeBytes ?? rec.fileSizeBytes ?? rec.bytes ?? 0);
    const publicId = rec.publicId
      ? String(rec.publicId)
      : rec.fileId
        ? String(rec.fileId)
        : undefined;
    const fileUrl = rec.fileUrl ? String(rec.fileUrl) : undefined;
    const url = rec.url ? String(rec.url) : fileUrl;
    const directUrl = rec.directUrl ? String(rec.directUrl) : undefined;
    const downloadUrl = rec.downloadUrl
      ? String(rec.downloadUrl)
      : fileUrl ?? url;

    return storageFileItemSchema.parse({
      id: String(rec.id ?? rec.materialId ?? publicId ?? idx + 1),
      publicId,
      fileId: rec.fileId ? String(rec.fileId) : publicId,
      name: String(
        rec.name ?? rec.title ?? rec.originalFilename ?? rec.fileName ?? 'Tệp không tên'
      ),
      fileType: String(rec.fileType ?? rec.format ?? 'OTHER').toUpperCase(),
      sizeBytes,
      sizeFormatted: String(
        rec.sizeFormatted ?? rec.fileSizeFormatted ?? formatBytesFallback(sizeBytes)
      ),
      courseId: rec.courseId ? String(rec.courseId) : undefined,
      courseName: rec.courseName ? String(rec.courseName) : undefined,
      uploadedAt: String(rec.uploadedAt ?? rec.createdAt ?? ''),
      downloadUrl,
      url,
      fileUrl,
      directUrl,
    });
  });
}

export async function deleteStorageFile(
  publicIdOrMaterialId: string
): Promise<{ success: boolean; message: string }> {
  const { data } = await api.delete<ApiResponse<{ message?: string }>>('/uploads', {
    params: { publicId: publicIdOrMaterialId },
  });
  return {
    success: true,
    message: data?.message || 'Đã xóa tệp và giải phóng dung lượng thành công',
  };
}
