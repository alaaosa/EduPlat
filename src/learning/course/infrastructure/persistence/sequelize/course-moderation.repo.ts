import { Injectable } from '@nestjs/common';
import { Section } from '../models/section.entity';
import { QueryTypes, Transaction } from 'sequelize';
import { Lesson } from 'src/lesson/models/lesson.model';
import { User } from 'src/user/entities/user.entity';
import { Instructer } from 'src/instructer/entities/instructer';
import { PublishStats } from 'src/learning/course/domain/entities/course.entity';
import { CourseCommandRepository } from './course-command.repo';

@Injectable()
export class CourseModerationRepository extends CourseCommandRepository {
  async findForReviewById(id: number) {
    return this.courseModel.findByPk(id, {
      attributes: ['id', 'status', 'instructerId'],
      include: [
        {
          model: Section,
          as: 'sections',
          attributes: [],
          include: [
            {
              model: Lesson,
              as: 'lessons',
              attributes: [],
            },
          ],
        },
        {
          model: Instructer,
          as: 'instructor',
          attributes: ['stripeAccountId'],
          required: true,
        },
      ],
    });
  }

  async getCourseState(courseId: number): Promise<PublishStats> {
    const [raw] = await this.sequelize.query<PublishStats>(
      `
      SELECT(
      (SELECT COUNT(id) FROM sections as s WHERE s.courseId = :id) as numOfSections ,
       (SELECT COUNT(*) FROM sections s WHERE s.courseId = :id
        AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.sectionId = s.id)) AS numEmptySections,
        (SELECT COUNT(id) FROM course_requirements as cr  WHERE cr.courseId = :courseId) as numRequirements ,
        (SELECT COUNT(id) FROM course_goals as cg  WHERE cg.courseId = :courseId) as numGoals,
        (SELECT COUNT(id) FROM course_audience as cg  WHERE cg.courseId = :courseId) as numAudiences    
      )
      `,
      { replacements: { id: courseId }, type: QueryTypes.SELECT },
    );
    return raw;
  }

  async getCourseStatusByInstructerIdAndCourseId(courseId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['status'],
      include: [
        {
          model: Instructer,
          as: 'instructer',
          attributes: [],
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['email', 'id'],
            },
          ],
        },
      ],
    });
  }

  async createCourseReject(
    courseId: number,
    reason: string,
    transaction?: Transaction,
  ) {
    return this.courseRejectModel.create(
      {
        courseId,
        reason,
      },
      { transaction },
    );
  }

  async deleteReject(courseRejectId: number, transaction?: Transaction) {
    return this.courseRejectModel.destroy({
      where: { id: courseRejectId },
      transaction,
    });
  }

  async updateReject(
    courseRejectId: number,
    reason: string,
    transaction?: Transaction,
  ) {
    return this.courseRejectModel.update(
      { reason },
      {
        where: { id: courseRejectId },
        transaction,
      },
    );
  }

  async createReasonOfReject(
    courseId: number,
    reason: string,
    transaction?: Transaction,
  ) {
    return this.courseRejectModel.upsert({ reason, courseId });
  }

  async deleteReasonOfReject(courseId: number, transaction?: Transaction) {
    return this.courseRejectModel.destroy({
      where: { courseId },
      transaction,
    });
  }

  async findCourseForReviewAndComments(courseId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['id', 'status'],
    });
  }
}
