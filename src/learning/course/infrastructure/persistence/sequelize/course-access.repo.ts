import { Injectable } from '@nestjs/common';
import { Enrollment } from '../../../../../enrollment/entities/enrollment.entity';
import { CourseCatalogRepository } from './course-catalog.repo';

@Injectable()
export class CourseAccessRepository extends CourseCatalogRepository {
  async getInstructerId(courseId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['instructerId'],
    });
  }

  async isExist(courseId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['id', 'price', 'instrcuterId'],
    });
  }

  async findCourseToSection(id: number, instructerId: number) {
    return this.courseModel.findOne({
      where: { id, instructerId },
      attributes: [],
    });
  }

  async findCourseToDelete(courseId: number, instructerId: number) {
    return this.courseModel.findOne({
      where: { id: courseId, instructerId },
      attributes: ['id', 'status'],
    });
  }

  async findCourseToLessonGuard(courseId: number, userId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['id'],
      include: [
        {
          model: Enrollment,
          where: { userId },
          as: 'enrollments',
          attributes: ['id'],
          required: false,
        },
      ],
    });
  }

  async findCourseToProgress(courseId: number, userId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['id'],
      include: [
        {
          model: Enrollment,
          as: 'enrollments',
          attributes: ['id'],
          where: { userId },
          required: false,
        },
      ],
    });
  }

  ownerCourse(instructerId: number, courseId: number) {
    return this.courseModel.findOne({
      where: { instructerId, id: courseId },
      attributes: ['id'],
    });
  }
}
