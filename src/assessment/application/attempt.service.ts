import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AttemptRepository } from '../infrastructure/repo/attempt';
import { ExamRepository } from '../infrastructure/repo/exam.repo';
import { AttemptStatus } from '../domain/shared/enum/attempt';
import { GradeService } from './grade.service';
import EventEmitter2 from 'eventemitter2';

@Injectable()
export class AttemptService {
  constructor(
    private readonly attemptRepository: AttemptRepository,
    private readonly examRepository: ExamRepository,
    private readonly gradeService: GradeService,
    private readonly eventEmmitter: EventEmitter2,
  ) {}

  // LESSON GUARD FROM CONTRLLER
  /**
   *
   * @param examId
   * @param userId
   * @param type
   * @param isEnrolled - get from lesson guard
   * @returns exam details with questions and answers
   */
  async start(
    examId: number,
    userId: number,
    isEnrolled: boolean, // => get from lesson guard
  ): Promise<{
    duration: number;
    questions: any[];
    attemptId: number;
    examId: number;
  }> {
    if (!isEnrolled) throw new ForbiddenException('not allowed for you');
    const exam =
      await this.examRepository.findQuestionsAndAnswersByExamId(examId);

    if (!exam) throw new NotFoundException('exam not found');

    const startedAt = new Date();

    const data = {
      startedAt,
      expiresAt: new Date(startedAt.getTime() + 60_000 * exam.duration),
      status: AttemptStatus.IN_PROGRESS,
    };

    const [attempt, isCreated] =
      await this.attemptRepository.findOrCreateAttempt(data, userId, examId);

    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new ForbiddenException('attempt was already submitted or expired');
    }

    if (!isCreated)
      this.checkAttemptDates(attempt.startedAt, attempt.expiresAt);

    return {
      duration: exam.duration,
      questions: this.covertQuestionsToView(exam.mcq_tf_questions),
      attemptId: attempt.id,
      examId: exam.id,
    };
  }

  private covertQuestionsToView(questions: any[]) {
    return questions.map((q) => ({
      id: q.id,
      question: q.question,
      type: q.type,
      answers: q.mcq_tf_answers.map((a) => ({
        id: a.id,
        answer: a.answer,
      })),
    }));
  }

  async checkAttempt(attemptId: number, timeOfAnswer: Date = new Date()) {
    const attempt = await this.attemptRepository.findAttemptDetails(attemptId);
    if (!attempt) throw new NotFoundException('attempt not found');
    this.checkAttemptDates(attempt.startedAt, attempt.expiresAt, timeOfAnswer);
  }

  private checkAttemptDates(
    startedAt: Date,
    expiresAt: Date,
    time_of_answer: Date = new Date(),
  ) {
    if (!startedAt || !expiresAt)
      throw new NotFoundException('attempt not found');

    const time = new Date(time_of_answer).getTime();
    const startDate = new Date(startedAt).getTime();
    const expiresDate = new Date(expiresAt).getTime();

    if (time < startDate || time > expiresDate)
      throw new ForbiddenException('exam time finished');
  }

  async submit(attemptId: number, userId: number, studentName: string) {
    const attempt =
      await this.attemptRepository.findAttemptDetailsToSubmit(attemptId);
    if (!attempt) throw new NotFoundException('attempt not found');
    if (attempt.userId !== userId)
      throw new ForbiddenException('attempt does not belong to this user');

    this.checkAttemptDates(attempt.startedAt, attempt.expiresAt);

    let allowed = [AttemptStatus.IN_PROGRESS, AttemptStatus.SUBMITTED].includes(
      attempt.status,
    );

    if (!allowed) throw new ForbiddenException('attempt not in progress');

    if (attempt.status === AttemptStatus.IN_PROGRESS) {
      await this.attemptRepository.updateAttemptStatus(
        attemptId,
        AttemptStatus.SUBMITTED,
      );
    }

    this.eventEmmitter.emit(`exam.submitted`, {
      idempotency_key: `exam-submitted-${attempt.id}`,
      examId: attempt.examId,
      userId,
      attemptId,
      studentName,
      type: attempt.exam.type,
    });
  }
}
