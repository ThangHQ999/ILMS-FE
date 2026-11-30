import { z } from 'zod';

export const dashboardClassSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  title: z.string().nullish(),
  status: z.string().nullish(),
  teachingRole: z.string().nullish(),
  enrolledCount: z.number().nullish(),
  instructor: z.object({ fullName: z.string().nullish() }).nullish(),
});
export type DashboardClass = z.infer<typeof dashboardClassSchema>;

export const todaySessionSchema = z.object({
  lessonSessionId: z.string().nullish(),
  id: z.string().nullish(),
  classId: z.string(),
  className: z.string().nullish(),
  courseName: z.string().nullish(),
  roomName: z.string().nullish(),
  sessionDate: z.string(),
  startShift: z.number().nullish(),
  endShift: z.number().nullish(),
  startTime: z.string().nullish(),
  endTime: z.string().nullish(),
});
export type TodaySession = z.infer<typeof todaySessionSchema>;

const assessmentRef = {
  deliveryId: z.string(),
  classId: z.string(),
  className: z.string(),
  courseId: z.string(),
  title: z.string(),
};
const activityType = z.enum(['ASSIGNMENT', 'QUIZ', 'EXAM']);

export const agendaSchema = z.object({
  totalTodos: z.number(),
  todos: z.array(
    z.object({
      ...assessmentRef,
      type: activityType,
      opensAt: z.string().nullish(),
      dueAt: z.string().nullish(),
      status: z.enum(['OVERDUE', 'IN_PROGRESS', 'OPEN', 'UPCOMING']),
    })
  ),
  recentGrades: z.array(
    z.object({ ...assessmentRef, type: activityType, score: z.number(), scoreMax: z.number().nullish(), releasedAt: z.string() })
  ),
});
export type Agenda = z.infer<typeof agendaSchema>;

export const teachingQueueSchema = z.object({
  toGrade: z.array(z.object({ ...assessmentRef, count: z.number(), oldestSubmittedAt: z.string().nullish() })),
  toRelease: z.array(z.object({ ...assessmentRef, closedAt: z.string().nullish() })),
  joinRequests: z.array(z.object({ classId: z.string(), className: z.string(), count: z.number() })),
  upcoming: z.array(
    z.object({ ...assessmentRef, type: activityType, dueAt: z.string(), submittedCount: z.number(), studentCount: z.number() })
  ),
});
export type TeachingQueue = z.infer<typeof teachingQueueSchema>;

export const attentionSchema = z.object({
  truncated: z.boolean(),
  items: z.array(
    z.object({
      classId: z.string(),
      className: z.string(),
      courseId: z.string(),
      courseName: z.string(),
      atRiskStudents: z.number(),
      weakConcepts: z.array(
        z.object({
          conceptId: z.string(),
          conceptName: z.string(),
          averageMastery: z.number().nullish(),
          studentsBelow: z.number(),
          assessedStudents: z.number(),
        })
      ),
    })
  ),
});
export type Attention = z.infer<typeof attentionSchema>;
