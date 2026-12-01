import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  followedPathSchema, learningPathSchema, type FollowedPath, type LearningPath,
} from '../schemas/learning-path.schema';

export async function getLearningPath(classId: string, courseId: string, target: string): Promise<LearningPath> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/learning-path/preview', {
    params: { classId, courseId, target },
  });
  return learningPathSchema.parse(data.data);
}

export async function getFollowedPath(classId: string, courseId: string): Promise<FollowedPath> {
  const { data } = await api.get<ApiResponse<unknown>>('/me/learning-path', { params: { classId, courseId } });
  return followedPathSchema.parse(data.data);
}

/** `standard` is the student's own, higher than the course's; omit it to keep the course's. */
export async function followPath(input: {
  classId: string;
  courseId: string;
  target: string;
  standard?: number;
}): Promise<FollowedPath> {
  const { data } = await api.put<ApiResponse<unknown>>('/me/learning-path', input);
  return followedPathSchema.parse(data.data);
}

export async function stopPath(classId: string, courseId: string): Promise<void> {
  await api.delete('/me/learning-path', { params: { classId, courseId } });
}
