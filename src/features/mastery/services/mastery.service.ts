import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';
import {
  classGapsSchema,
  classHeatmapSchema,
  graphHeatmapSchema,
  masteryDeltaSchema,
  studentMasterySchema,
  type ClassGaps,
  type ClassHeatmap,
  type GraphHeatmap,
  type MasteryDelta,
  type StudentMastery,
} from '../schemas/mastery.schema';

interface ClassHeatmapParams {
  classId: string;
  courseId: string;
  page: number;
  size: number;
  search: string;
}

/** GET /api/v1/classes/{classId}/knowledge-heatmap */
export async function getClassHeatmap({
  classId,
  courseId,
  page,
  size,
  search,
}: ClassHeatmapParams): Promise<ClassHeatmap> {
  const keyword = search.trim();
  const { data } = await api.get<ApiResponse<unknown>>(`/classes/${classId}/knowledge-heatmap`, {
    params: { courseId, page, size, ...(keyword && { search: keyword }) },
  });
  return classHeatmapSchema.parse(data.data);
}

/** GET /api/v1/classes/{classId}/knowledge-gaps */
export async function getClassGaps(
  classId: string,
  courseId: string,
  threshold: number
): Promise<ClassGaps> {
  const { data } = await api.get<ApiResponse<unknown>>(`/classes/${classId}/knowledge-gaps`, {
    params: { courseId, threshold },
  });
  return classGapsSchema.parse(data.data);
}

/** GET /api/v1/classes/{classId}/students/{studentId}/knowledge-mastery */
export async function getStudentMastery(
  classId: string,
  studentId: string,
  courseId: string
): Promise<StudentMastery> {
  const { data } = await api.get<ApiResponse<unknown>>(
    `/classes/${classId}/students/${studentId}/knowledge-mastery`,
    { params: { courseId } }
  );
  return studentMasterySchema.parse(data.data);
}

/** GET /api/v1/courses/{courseId}/knowledge-heatmap/graph. A student id selects STUDENT scope. */
export async function getGraphHeatmap(
  courseId: string,
  classId: string,
  studentId: string | null
): Promise<GraphHeatmap> {
  const { data } = await api.get<ApiResponse<unknown>>(
    `/courses/${courseId}/knowledge-heatmap/graph`,
    {
      params: studentId
        ? { classId, scope: 'STUDENT', studentId }
        : { classId, scope: 'CLASS_AVERAGE' },
    }
  );
  return graphHeatmapSchema.parse(data.data);
}

/** GET /api/v1/classes/{classId}/attempts/{attemptId}/mastery-delta */
export async function getMasteryDelta(classId: string, attemptId: string): Promise<MasteryDelta> {
  const { data } = await api.get<ApiResponse<unknown>>(
    `/classes/${classId}/attempts/${attemptId}/mastery-delta`
  );
  return masteryDeltaSchema.parse(data.data);
}
