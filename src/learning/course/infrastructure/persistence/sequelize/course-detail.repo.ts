import { Injectable, NotFoundException } from '@nestjs/common';
import { Section } from '../models/section.entity';
import { Transaction } from 'sequelize';
import { CourseReject } from '../models/course.reject';
import { CourseEntity } from 'src/learning/course/domain/entities/course.entity';
import { CourseAccessRepository } from './course-access.repo';

@Injectable()
export class CourseRepository extends CourseAccessRepository {
  async;
  async findById(id: number) {
    return this.courseModel.findByPk(id);
  }

  async findForPreviewById(id: number) {
    return this.courseModel.findByPk(id, {
      attributes: ['id', 'status'],
    });
  }

  async getCourseEntity(id: number, Transaction?: Transaction) {
    const course = await this.courseModel.findOne({
      where: { id },
      attributes: [
        'id',
        'title',
        'category',
        'level',
        'language',
        'status',
        'price',
        'description',
        'thumbnail',
      ],
    });
    if (!course) throw new NotFoundException('course not found');
    return CourseEntity.instance(course);
  }

  async findAll() {
    return this.courseModel.findAll({
      include: this.courseRelations,
    });
  }

  async findByIdAndCourseReject(id: number) {
    return this.courseModel.findByPk(id, {
      attributes: [],
      include: [
        {
          model: CourseReject,
          as: 'courseReject',
          attributes: ['id', 'reason'],
          required: false,
        },
      ],
    });
  }

  async findBySlug(slug: string) {
    return this.courseModel.findOne({
      where: { slug },
      include: this.courseRelations,
    });
  }

  async exists(id: number) {
    const count = await this.courseModel.count({
      where: { id },
    });
    return count > 0;
  }

  async existsByTitleAndInstructor(title: string, instructorId: number) {
    return this.courseModel.findOne({
      where: {
        title,
        instructerId: instructorId,
      },
    });
  }

  async findInstructerIdFromCourse(courseId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['instructerId'],
    });
  }

  findCoursesToHome() {}

  async coursePreview(id: number, transaction?: Transaction) {
    return this.courseModel.findOne({
      where: { id },
      attributes: ['id', 'status'],
      transaction,
      include: [
        {
          model: Section,
          as: 'sections',
          order: [['id', 'ASC']],
          attributes: ['id', 'title', 'description'],
        },
      ],
    });
  }

  async findRequirementsByCourseId(courseId: number) {
    return this.requirementModel.findAll({
      where: { courseId },
    });
  }

  async findGoalsByCourseId(courseId: number) {
    return this.goalModel.findAll({
      where: { courseId },
    });
  }

  async findAudiencesByCourseId(courseId: number) {
    return this.audienceModel.findAll({
      where: { courseId },
    });
  }
}
