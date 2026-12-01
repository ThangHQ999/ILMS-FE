import { api } from '@/lib/axios';

export interface PrerequisiteInput {
  prerequisiteCode: string;
  conceptCode: string;
}

/** POST /api/v1/knowledge-graphs/courses/{courseId}/prerequisites */
export async function addPrerequisite(courseId: string, input: PrerequisiteInput): Promise<void> {
  await api.post(`/knowledge-graphs/courses/${courseId}/prerequisites`, input);
}

/** DELETE /api/v1/knowledge-graphs/courses/{courseId}/prerequisites/{id} */
export async function removePrerequisite(courseId: string, linkId: string): Promise<void> {
  await api.delete(`/knowledge-graphs/courses/${courseId}/prerequisites/${linkId}`);
}
