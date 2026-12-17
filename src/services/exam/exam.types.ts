export interface IExamAttempt {
  _id: string;
  examId: string;
  student: number;
  questionOrder: Array<IQuestion>;
  responses: Array<IResponse>;
  attemptNumber: number;
  status: string;
  deleted: boolean;
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
  startTime: string; // ISO date
  endTime: string; // ISO date
  grade: number;
  passed: boolean;
  totalScore: number;
  totalTime: number;
  isComplete: boolean;

  // Virtuals
  exam: IExam;
  user: IStudent;
}

interface IStudent {
  _id: string;
  cid: number;
  fname: string;
  lname: string;
  name: string;
}

export interface IExam {
  _id: string;
  title: string;
  description: string;
  certCode: string;
  questions: Array<IQuestion>;
  isActive: boolean;
  createdBy: number;
  createdAt: string; // ISO Date
  updatedAt: string; // ISO Date

  // Virtuals
  user: IStudent;
  certification: IMilestone;
}

interface IMilestone {
  _id: string;
  code: string;
  name: string;
}

/** `GET /exam` omits `questions`; only the detail endpoint returns them. */
export type IExamListItem = Omit<IExam, 'questions'>;

export interface IQuestion {
  _id: string;
  text: string;
  isActive: boolean;
  options: Array<{ _id?: string; text: string; isCorrect: boolean }>;
  multiCorrect: boolean;
}

export interface IResponse {
  questionId: string;
  selectedOptions: Array<string>;
  timeSpent: number;
  isCorrect: boolean;
  question?: IQuestion;
}

export interface IExamAttemptsResponse {
  amount: number;
  attempts: Array<IExamAttempt>;
  students: Array<{
    _id: string;
    cid: number;
    fname: string;
    lname: string;
  }>;
}
