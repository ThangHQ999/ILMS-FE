import { z } from 'zod';
import { classItemSchema, type ClassItem, type TeachingRole } from './class.schema';

const upcomingClassSessionSchema = z.object({
  lessonSessionId: z.string(),
  sessionDate: z.string(),
  startTime: z.string().nullish(),
  endTime: z.string().nullish(),
  startShift: z.number().nullish(),
  endShift: z.number().nullish(),
  roomName: z.string().nullish(),
  courseName: z.string().nullish(),
  note: z.string().nullish(),
});

export type UpcomingClassSession = z.infer<typeof upcomingClassSessionSchema>;

export const classOverviewResponseSchema = z.object({
  classInfo: classItemSchema,
  stats: z.object({
    coursesCount: z.number().int().nonnegative(),
    studentsCount: z.number().int().nonnegative(),
    teachersCount: z.number().int().nonnegative(),
  }),
  viewer: z.object({
    role: z.string().nullable(),
    canReadAnnouncements: z.boolean(),
    canPostAnnouncements: z.boolean(),
    canManageSessions: z.boolean(),
  }),
  announcements: z.array(z.object({ id: z.string() }).passthrough()).max(10),
  upcomingSessions: z.array(upcomingClassSessionSchema).max(4),
  recentSession: upcomingClassSessionSchema.nullish(),
  sessionsCount: z.number().int().nonnegative().nullable(),
});

export const classCourseSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  status: z.enum(['ACTIVE', 'PENDING', 'COMPLETED']).default('ACTIVE'),
  chaptersCount: z.number().optional(),
  materialsCount: z.number().optional(),
  instructorName: z.string().optional(),
  instructorAvatar: z.string().optional(),
  instructorColor: z.string().optional(),
  hasAiTutor: z.boolean().optional(),
  badge: z.string().optional(),
  description: z.string().optional(),
  credits: z.number().optional(),
  currentWeek: z.string().optional(),
  lecturesCount: z.number().optional(),
  knowledgeNodesCount: z.number().optional(),
  quizzesCount: z.number().optional(),
  teachingProgress: z.number().optional(),
  specialFeature: z.string().optional(),
  specialFeatureIcon: z.string().optional(),
  semester: z.string().optional(),
  academicYear: z.string().optional(),
  teacherId: z.string().nullish(),
  classAvgScore: z.number().optional(),
  studentsCount: z.number().optional(),
  backgroundUrl: z.string().optional(),
  thumbnailUrl: z.string().optional(),
});
export type ClassCourse = z.infer<typeof classCourseSchema>;

export const assignCourseInputSchema = z.object({
  courseId: z.string().min(1),
  teacherId: z.string().optional(),
  semester: z.string().optional(),
  academicYear: z.string().optional(),
});
export type AssignCourseInput = z.infer<typeof assignCourseInputSchema>;

export const updateClassCourseInputSchema = z.object({
  teacherId: z.string().optional(),
  clearTeacher: z.boolean().optional(),
  semester: z.string().optional(),
  academicYear: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});
export type UpdateClassCourseInput = z.infer<typeof updateClassCourseInputSchema>;

export const courseTemplateSchema = z.object({
  id: z.string(),
  title: z.string(),
  badge: z.string(),
  credits: z.number().default(3),
  description: z.string(),
  usedCount: z.number().default(0),
});
export type CourseTemplate = z.infer<typeof courseTemplateSchema>;

export const classAnnouncementSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  authorName: z.string(),
  authorRole: z.string().default('Chủ lớp'),
  authorInitials: z.string().default('LN'),
  authorColor: z.string().default('bg-blue-700'),
  createdAt: z.string().nullish().transform((v) => v ?? ''),
  isPinned: z.boolean().default(false),
  pinBadge: z.string().optional(),
  badgeType: z.enum(['error', 'secondary', 'primary', 'archived', 'poll']).optional(),
  attachments: z
    .array(
      z.object({
        name: z.string(),
        size: z.string(),
        desc: z.string().optional(),
        type: z.enum(['pdf', 'pptx', 'cpp', 'doc', 'link']),
        url: z.string().optional(),
      })
    )
    .optional(),
  readCount: z.number().optional(),
  totalStudents: z.number().optional(),
  readPercent: z.number().optional(),
  commentsCount: z.number().optional(),
  dueText: z.string().optional(),
  tag: z.string().optional(),
  poll: z
    .object({
      totalVotes: z.number(),
      options: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          votes: z.number(),
          percent: z.number(),
        })
      ),
      deadlineText: z.string(),
    })
    .optional(),
  isArchived: z.boolean().optional(),
});
export type ClassAnnouncement = z.infer<typeof classAnnouncementSchema>;

export const ploStatusSchema = z.enum(['EXCELLENT', 'PASSED', 'NEEDS_SUPPORT']);
export type PloStatus = z.infer<typeof ploStatusSchema>;

export const gradebookStudentSchema = z.object({
  id: z.string(),
  stt: stringOrNumber(),
  name: z.string(),
  studentCode: z.string(),
  email: z.string(),
  avatar: z.string().default('SV'),
  avatarColor: z.string().default('bg-blue-100 text-blue-700'),
  attendanceScore: z.number(),
  quizScore: z.number(),
  labScore: z.number(),
  midtermScore: z.number(),
  finalScore: z.number(),
  letterGrade: z.string(),
  ploPercent: z.number(),
  ploStatus: ploStatusSchema,
  warning: z.string().optional(),
  totalGpa: z.number().optional(),
  plo1: z.object({ percent: z.number(), status: z.string() }).optional(),
  plo2: z.object({ percent: z.number(), status: z.string() }).optional(),
  plo3: z.object({ percent: z.number(), status: z.string(), isHole: z.boolean().optional() }).optional(),
  plo4: z.object({ percent: z.number(), status: z.string() }).optional(),
});
export type GradebookStudent = z.infer<typeof gradebookStudentSchema>;

function stringOrNumber() {
  return z.union([z.string(), z.number()]).transform((v) => String(v));
}

export const gradebookAiAnalysisSchema = z.object({
  averageScore: z.number().default(7.92),
  ploPassRate: z.number().default(88.1),
  ploPassedCount: z.number().default(37),
  totalStudents: z.number().default(42),
  gradingProgress: z.string().default('14/16'),
  gradingPercent: z.number().default(95.8),
  earlyInterventionCount: z.number().default(3),
  distribution: z.object({
    gradeA: z.object({ percent: z.number(), count: z.number() }),
    gradeB: z.object({ percent: z.number(), count: z.number() }),
    gradeC: z.object({ percent: z.number(), count: z.number() }),
    gradeDF: z.object({ percent: z.number(), count: z.number() }),
  }),
  recommendedTopic: z.string(),
  recommendedDescription: z.string(),
});
export type GradebookAiAnalysis = z.infer<typeof gradebookAiAnalysisSchema>;

export const classMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  studentCode: z.string().optional(),
  email: z.string(),
  role: z.enum(['OWNER', 'TEACHER', 'STUDENT']).default('STUDENT'),
  status: z.enum(['APPROVED', 'PENDING']).default('APPROVED'),
  avatar: z.string().default('SV'),
  avatarUrl: z.string().optional(),
  isClassLeader: z.boolean().optional(),
  leaderBadge: z.string().optional(),
  attendanceRate: z.number().optional(),
  knowledgeNodesUnlocked: z.number().optional(),
  knowledgeNodesTotal: z.number().optional(),
  knowledgePercent: z.number().optional(),
  gpa: z.number().optional(),
  learningStatus: z.enum(['EXCELLENT', 'ACTIVE', 'NEED_HELP', 'NORMAL', 'AT_RISK']).optional(),
  statusBadge: z.string().optional(),
  statusDetail: z.string().optional(),
  joinedAt: z.string().optional(),
});
export type ClassMember = z.infer<typeof classMemberSchema>;

export const materialFormatSchema = z.enum([
  'PDF',
  'PPTX',
  'QUIZ',
  'CODE',
  'DOC',
  'OTHER',
]);
export type MaterialFormat = z.infer<typeof materialFormatSchema>;

export const classMaterialSchema = z.object({
  id: z.string(),
  courseId: z.string().optional(),
  stt: z.string().optional(),
  title: z.string(),
  filename: z.string(),
  subjectName: z.string(),
  subjectCode: z.string(),
  category: z.string(),
  categoryType: z.enum(['syllabus', 'slide', 'quiz', 'code', 'curriculum', 'other']).default('slide'),
  format: materialFormatSchema.default('PDF'),
  size: z.string(),
  updatedAt: z.string().nullish().transform((v) => v ?? ''),
  aiStatus: z.string(),
  aiStatusType: z.enum(['synced', 'ready', 'quiz', 'code', 'standard']).default('ready'),
  conceptsCount: z.number().default(0).optional(),
  viewsCount: z.number().default(0),
  isPinned: z.boolean().default(false),
  badge: z.string().optional(),
  subDetail: z.string().optional(),
  url: z.string().optional(),
  fileUrl: z.string().optional(),
  downloadUrl: z.string().optional(),
});
export type ClassMaterial = z.infer<typeof classMaterialSchema>;

export interface ClassDetailData {
  classInfo: ClassItem;
  courses: ClassCourse[];
  announcements: ClassAnnouncement[];
  gradebookStudents: GradebookStudent[];
  gradebookAi: GradebookAiAnalysis;
  members: ClassMember[];
  materials?: ClassMaterial[];
  courseTemplates?: CourseTemplate[];
  isClassInfoLive?: boolean;
  callerRole?: TeachingRole;
  isMembersLive?: boolean;
  isCoursesLive?: boolean;
}
