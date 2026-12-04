import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Grade } from '../model/grade';
import { StudentAnswer } from '../model/student-answer';
import { CreationAttributes } from 'sequelize';

@Injectable()
export class GradeRepository {
  constructor(
    @InjectModel(Grade) private readonly gradeModel: typeof Grade,
    @InjectModel(StudentAnswer)
    private readonly studentAnswerModel: typeof StudentAnswer,
  ) {}

  saveStudentAnswers(
    data: Omit<
      CreationAttributes<StudentAnswer>,
      'id' | 'userId' | 'examId' | 'attemptId'
    >[],
    userId: number,
    examId: number,
    attemptId: number,
  ) {
    if (data.length === 0) return Promise.resolve([]);
    return this.studentAnswerModel.bulkCreate(
      data.map((answer) => ({ ...answer, userId, examId, attemptId })),
      {
        updateOnDuplicate: [
          'studentAnswerId',
          'attemptId',
          'createdAt',
          'updatedAt',
        ],
      },
    );
  }

  async getStudentAnswersByExamIdAndUserId(
    examId: number,
    userId: number,
    attemptId: number,
  ) {
    const answers = await this.studentAnswerModel.findAll({
      where: { examId, userId, attemptId },
      attributes: ['questionId', 'studentAnswerId'],
    });
    return answers.map((answer) => ({
      id: answer.questionId,
      answerId: answer.studentAnswerId,
    }));
  }

  findGradeByAttempt(attemptId: number) {
    return this.gradeModel.findOne({ where: { attemptId } });
  }

  saveGrade(
    data: Omit<CreationAttributes<Grade>, 'userId' | 'examId' | 'attemptId'>,
    userId: number,
    examId: number,
    attemptId: number,
  ) {
    return this.gradeModel.upsert({ ...data, userId, examId, attemptId });
  }
}
