import { Injectable } from '@nestjs/common';
import { Course } from '../models/course.entity';
import { CreationAttributes, Transaction } from 'sequelize';
import { CourseRequirement } from 'src/learning/course/infrastructure/persistence/models/course_items/course.requirements';
import { CourseGoal } from 'src/learning/course/infrastructure/persistence/models/course_items/course.goal';
import { CourseAudience } from 'src/learning/course/infrastructure/persistence/models/course_items/course.audience';
import { CourseStatus } from '../../../domain/enums';
import { CourseRepositoryBase } from './course.repo.base';

@Injectable()
export class CourseCommandRepository extends CourseRepositoryBase {
  async create(
    course: Omit<CreationAttributes<Course>, ''>,
    transaction?: Transaction,
  ) {
    return this.courseModel.create(course, { transaction });
  }

  async createPrice(
    id: number,
    values: Partial<CreationAttributes<Course>>,
    instructerId: number,
    transaction?: Transaction,
  ) {
    return this.courseModel.update(values, {
      where: { id, instructerId },
      transaction,
    });
  }

  async updateStatus(
    id: number,
    status: CourseStatus,
    transaction?: Transaction,
  ) {
    return this.courseModel.update(
      { status },
      {
        where: { id },
        transaction,
      },
    );
  }

  async delete(id: number) {
    return this.courseModel.destroy({
      where: { id },
    });
  }

  async changeStatus(id: number) {
    return this.courseModel.findByPk(id, {
      attributes: [],
    });
  }

  async createRequirements(
    requirements: Omit<CreationAttributes<CourseRequirement>, 'courseId'>[],
    courseId: number,
    transaction?: Transaction,
  ) {
    return this.requirementModel.bulkCreate(
      requirements.map((requirement) => ({
        ...requirement,
        courseId,
      })),
      { transaction },
    );
  }

  async createGoals(
    goals: Omit<CreationAttributes<CourseGoal>, 'courseId'>[],
    courseId: number,
    transaction?: Transaction,
  ) {
    return this.goalModel.bulkCreate(
      goals.map((goal) => ({
        ...goal,
        courseId,
      })),
      { transaction },
    );
  }

  async createAudiences(
    audiences: Omit<CreationAttributes<CourseAudience>, 'courseId'>[],
    courseId: number,
    transaction?: Transaction,
  ) {
    return this.audienceModel.bulkCreate(
      audiences.map((audience) => ({
        ...audience,
        courseId,
      })),
      { transaction },
    );
  }

  async incrementLessonsCount(courseId: number, transaction?: Transaction) {
    return this.courseModel.increment('numOfLessons', {
      by: 1,
      where: { id: courseId },
      transaction,
    });
  }

  async softDeleteCourse(
    courseId: number,
    instructerId: number,
    transaction?: Transaction,
  ) {
    return this.courseModel.destroy({
      where: { id: courseId, instructerId },
      transaction,
    });
  }

  async hardDeleteCourse(
    courseId: number,
    instructerId: number,
    transaction?: Transaction,
  ) {
    return this.courseModel.destroy({
      where: { id: courseId, instructerId },
      force: true,
      transaction,
    });
  }

  async updateCourseDuration(
    courseId: number,
    duration: number,
    transaction?: Transaction,
  ) {
    return this.courseModel.increment(
      { total_duration: duration },
      {
        where: { id: courseId },
        transaction,
      },
    );
  }
}
