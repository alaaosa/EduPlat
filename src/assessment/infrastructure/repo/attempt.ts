import { InjectModel } from '@nestjs/sequelize';
import { Attempt } from '../model/attempt';
import { CreationAttributes } from 'sequelize';
import { AttemptStatus } from 'src/assessment/domain/shared/enum/attempt';
import { Exam } from '../model/exam';
import { duration } from 'node_modules/zod/v4/classic/iso.cjs';

export class AttemptRepository {
  constructor(
    @InjectModel(Attempt) private readonly attemptModel: typeof Attempt,
  ) {}

  create(
    data: Omit<CreationAttributes<Attempt>, 'examId' | 'userId'>,
    userId: number,
    examId: number,
  ) {
    return this.attemptModel.create({ ...data, userId, examId });
  }

  findOrCreateAttempt(
    data: Omit<CreationAttributes<Attempt>, 'examId' | 'userId'>,
    userId: number,
    examId: number,
  ): Promise<[Attempt, boolean]> {
    return this.attemptModel.findOrCreate({
      where: { userId, examId },
      defaults: { userId, examId, ...data },
    });
  }

  findAttemptDetails(attemptId: number) {
    return this.attemptModel.findByPk(attemptId, {
      attributes: ['examId', 'startedAt', 'expiresAt'],
    });
  }
  findAttemptDetailsToSubmit(attemptId: number) {
    return this.attemptModel.findByPk(attemptId, {
      attributes: ['examId', 'userId', 'status', 'startedAt', 'expiresAt'],
      include: [
        {
          model: Exam,
          as: 'exam',
          attributes: ['type'],
        },
      ],
    });
  }

  updateAttemptStatus(id: number, status: AttemptStatus) {
    return this.attemptModel.update({ status }, { where: { id } });
  }

  async getAttemptTime(id: number): Promise<
    | {
        examId: number;
        attemptId: number;
        userId: number;
        duration: number;
      }
    | undefined
  > {
    const details = await this.attemptModel.findByPk(id, {
      attributes: ['id', 'examId', 'userId'],
      include: [
        {
          model: Exam,
          as: 'exam',
          attributes: ['duration'],
          required: true,
        },
      ],
    });

    return details
      ? {
          examId: details.examId,
          attemptId: details.id,
          userId: details.userId,
          duration: details.exam.duration,
        }
      : undefined;
  }
}
