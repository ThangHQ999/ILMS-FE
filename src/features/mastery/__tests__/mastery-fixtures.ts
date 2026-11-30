/** Test payloads shaped like the backend responses (existing fields only unless noted). */

export const CELL = {
  conceptId: 'INGESTION_avl',
  conceptName: 'AVL',
  category: 'General',
  masteryPercent: 45,
  masteryStatus: 'DEVELOPING',
  quizAttempts: 1,
  correctCount: 1,
  totalQuestions: 2,
  evidenceCount: 2,
  linkedLessonIds: [],
  linkedQuizIds: [],
};

export const HEATMAP = {
  classId: 'k1',
  className: 'SE01',
  courseId: 'c1',
  courseTitle: 'Data structures',
  generatedAt: '2026-11-29T10:00:00+07:00',
  concepts: [
    { conceptId: 'INGESTION_avl', conceptName: 'AVL', category: 'General' },
    { conceptId: 'INGESTION_heap', conceptName: 'Heap', category: 'General' },
  ],
  students: {
    items: [
      {
        studentId: 's1',
        studentName: 'An Nguyen',
        email: 'student@example.test',
        avatarUrl: null,
        overallMastery: 45,
        evidenceCount: 2,
        conceptMastery: [
          CELL,
          {
            ...CELL,
            conceptId: 'INGESTION_heap',
            conceptName: 'Heap',
            masteryPercent: null,
            masteryStatus: 'NOT_STARTED',
            evidenceCount: 0,
            correctCount: 0,
            totalQuestions: 0,
          },
        ],
      },
    ],
    pageNumber: 0,
    pageSize: 50,
    totalElements: 60,
    totalPages: 2,
    last: false,
  },
  classAverages: [
    {
      conceptId: 'INGESTION_avl',
      conceptName: 'AVL',
      averageMastery: 78,
      masteryStatus: 'PROFICIENT',
      assessedStudents: 40,
      totalStudents: 60,
    },
    {
      conceptId: 'INGESTION_heap',
      conceptName: 'Heap',
      averageMastery: null,
      masteryStatus: 'NOT_STARTED',
      assessedStudents: 0,
      totalStudents: 60,
    },
  ],
};

export const GAPS = {
  classId: 'k1',
  courseId: 'c1',
  threshold: 50,
  gapCount: 1,
  gaps: [
    {
      conceptId: 'INGESTION_avl',
      conceptName: 'AVL',
      category: 'General',
      averageMastery: 42,
      studentsBelow: 3,
      assessedStudents: 4,
      totalStudents: 60,
      percentBelow: 75,
    },
  ],
  atRiskStudents: [
    {
      studentId: 's1',
      studentName: 'An Nguyen',
      email: 'student@example.test',
      overallMastery: 30,
      weakConceptCount: 3,
    },
  ],
};

export const STUDENT = {
  studentId: 's1',
  studentName: 'An Nguyen',
  overallMastery: 45,
  evidenceCount: 2,
  totalConcepts: 1,
  concepts: [
    {
      ...CELL,
      quizMastery: 45,
      socraticMastery: null,
      lastAttemptAt: '2026-11-20T09:30:00',
      trend: null,
      evidence: [
        {
          assessmentId: 'a1',
          assessmentTitle: 'Quiz 1',
          quizId: 'q1',
          questionId: 'qq1',
          submittedAt: '2026-11-20T09:30:00',
          correct: false,
        },
      ],
    },
  ],
  knowledgeGaps: [],
  strengths: [],
};
