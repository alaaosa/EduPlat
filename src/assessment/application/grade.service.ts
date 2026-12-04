import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { GradeRepository } from '../infrastructure/repo/grade';
import { StudentAnswerDTO } from '../presentation/dto/student-answer';
import { ExamRepository } from '../infrastructure/repo/exam.repo';
import { GradeEntity } from '../domain/entity/grade';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { ExamTypes } from '../domain/shared/enum/types-of-exam';
import { ExamGradedEventData } from '../domain/shared/interfaces/ExamGradedEventData';
import { PromiseAll } from 'src/common/functions/handle.promise.all';
import { AttemptRepository } from '../infrastructure/repo/attempt';

@Injectable()
export class GradeService {
  constructor(
    private readonly gradeRepo: GradeRepository,
    private readonly examRepo: ExamRepository,
    private readonly attemptRepository: AttemptRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async saveStudentAnswer(dto: StudentAnswerDTO, userId: number, attemptId: number) {
    let result:
      | {
          examId: number;
          userId: number;
          attemptId: number;
          duration: number;
        }
      | undefined;

    result = await this.attemptRepository.getAttemptTime(attemptId);
    if (!result) throw new ForbiddenException('not allowed');

    if (result.userId !== userId || result.attemptId !== attemptId) {
      throw new ForbiddenException(
        'You are not allowed to submit answers for this exam',
      );
    }

    await this.gradeRepo.saveStudentAnswers(
      [{
        questionId: dto.questionId,
        studentAnswerId: dto.answerId,
        createdAt: new Date(),
        version: 1,
      }],
      userId,
      result.examId,
      attemptId,
    );
  }

  @OnEvent('exam.submitted')
  async gradeExam(payload: {
    idempotency_key: string;
    examId: number;
    userId: number;
    attemptId: number;
    studentName: string;
    type: string;
  }) {
    const { idempotency_key, examId, userId, attemptId, studentName, type } =
      payload;
    const existingGrade = await this.gradeRepo.findGradeByAttempt(attemptId);
    if (existingGrade) return { score: existingGrade.score };
    try {
      const [exam, answers] = await PromiseAll([
        this.examRepo.findByExamIdToGrade(examId),
        this.gradeRepo.getStudentAnswersByExamIdAndUserId(
          examId,
          userId,
          attemptId,
        ),
      ]);

      if (!exam || !answers || answers.length === 0)
        throw new BadRequestException('Exam not found');

      const GradeDomain = new GradeEntity(exam.answers, answers);
      const studentGrade = GradeDomain.grade();

      await this.gradeRepo.saveGrade(
        { score: studentGrade },
        userId,
        examId,
        attemptId,
      );

      const isPassed = studentGrade >= exam.passingScore;
      if (type === ExamTypes.FINAL) {
        await this.eventEmitter.emitAsync(`exam.${type}.graded`, {
          idempotency_key,
          studentName,
          examId,
          type,
          isPassed,
          score: studentGrade,
          userId,
        } satisfies ExamGradedEventData);
      }

      return { score: studentGrade, isPassed };
    } catch (error) {
      // Allow a retry to grade again if persistence or event delivery failed.
      throw error;
    }
  }
}
