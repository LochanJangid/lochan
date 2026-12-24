import rawExams from "../data/exams.json";

export function getExams() {
  return rawExams.exams;
}

export function getAllExamQuestions() {
  return rawExams.exams.flatMap((exam) =>
    exam.questions.map((q) => ({
      ...q,
      examSlug: exam.slug,
      examTitle: exam.title,
      shortLabel: exam.shortLabel,
    }))
  );
}
