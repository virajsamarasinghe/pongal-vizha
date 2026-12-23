export type EventSettings = {
  title: string;
  tagline: string;
  /** ISO string; null until the admin sets it */
  startAt: string | null;
  /** GridFS id of uploaded background music, if any */
  musicId: string | null;
  /** When true, quizzes are playable only after startAt */
  lockQuizzesUntilStart: boolean;
  /** The quiz the projector is showing (its countdown, then its ranking); null shows the welcome stage */
  screenQuizId: string | null;
  /** Bumped by the admin to (re)play the winners ceremony on the projector */
  ceremonyAt: number | null;
};

export type Question = {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  points: number;
  timeLimitSec: number;
  videoId: string | null;
  explanation: string;
};

export type Quiz = {
  _id: string;
  title: string;
  description: string;
  introVideoId: string | null;
  isActive: boolean;
  revealAnswers: boolean;
  questions: Question[];
  createdAt: string;
  /** Quiz timer (ISO strings). Both null = no timer: the quiz follows the event start. */
  opensAt: string | null;
  closesAt: string | null;
};

/**
 * scheduled: not open yet · live: open with a closing time · open: open, no closing time · closed: time is up
 */
export type QuizStatus = "scheduled" | "live" | "open" | "closed";
export type QuizWindow = { status: QuizStatus; opensAt: string | null; closesAt: string | null };

/** What participants receive while playing: no answers. */
export type PublicQuestion = Omit<Question, "correctIndex" | "explanation">;
export type PublicQuiz = Omit<Quiz, "questions"> & { questions: PublicQuestion[] };

export type SubmissionAnswer = {
  questionId: string;
  selectedIndex: number | null;
  correct: boolean;
  points: number;
};

export type Submission = {
  _id: string;
  quizId: string;
  name: string;
  team: string;
  answers: SubmissionAnswer[];
  score: number;
  maxScore: number;
  durationMs: number;
  createdAt: string;
};

export type MediaFile = {
  _id: string;
  filename: string;
  contentType: string;
  length: number;
  kind: "video" | "music";
  uploadDate: string;
  /** Where the file lives: Cloudinary CDN, or MongoDB GridFS (fallback) */
  source: "cloudinary" | "mongodb";
  url: string | null;
};
