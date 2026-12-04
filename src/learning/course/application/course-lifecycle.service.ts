import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { CourseRepository } from '../infrastructure/persistence/sequelize';
import { CourseStatus } from '../domain/enums';

@Injectable()
export class CourseLifecycleService {
  constructor(
    @InjectConnection() private sequlize: Sequelize,
    private readonly courseRepository: CourseRepository,
  ) {}
  async deleteCourse(courseId: number, instructerId: number) {
    const course = await this.courseRepository.findCourseToDelete(
      courseId,
      instructerId,
    );
    if (!course) throw new NotFoundException('Course not found ');

    if (
      course.status === CourseStatus.REJECTED ||
      course.status === CourseStatus.PENDING_REVIEW ||
      course.status === CourseStatus.DRAFT
    ) {
      await this.courseRepository.hardDeleteCourse(courseId, instructerId);
      return true;
    }

    return this.sequlize.transaction(async (transaction) => {
      const deleteCourse = await this.courseRepository.softDeleteCourse(
        courseId,
        instructerId,
        transaction,
      );

      if (!deleteCourse)
        throw new NotFoundException(
          'Course not found or you are not authorized to delete this course',
        );

      await this.courseRepository.updateStatus(
        courseId,

        CourseStatus.DELETED,

        transaction,
      );

      return true;
    });
  }
}
