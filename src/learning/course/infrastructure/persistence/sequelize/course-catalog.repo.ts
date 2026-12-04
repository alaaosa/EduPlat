import { Injectable } from '@nestjs/common';
import { Course } from '../models/course.entity';
import { Sequelize } from 'sequelize';
import { User } from 'src/user/entities/user.entity';
import { Enrollment } from '../../../../../enrollment/entities/enrollment.entity';
import { CourseStatus } from '../../../domain/enums';
import { Instructer } from 'src/instructer/entities/instructer';
import { CourseModerationRepository } from './course-moderation.repo';

@Injectable()
export class CourseCatalogRepository extends CourseModerationRepository {
  async findAllToIndexed() {
    return this.courseModel.findAll({
      include: [
        {
          model: User,
          as: 'instructer',
        },
      ],
    });
  }

  async syncAllCourses() {
    return this.courseModel.findAll({
      attributes: [
        [
          Sequelize.literal(`(
            SELECT COALESCE(SUM(videos.duration), 0)
            FROM videos AS videos
            INNER JOIN Lessons AS lessons
              ON lessons.id = videos.lessonId
            INNER JOIN Sections AS sections
              ON sections.id = lessons.sectionId
            WHERE sections.courseId = Course.id
          )`),
          'course_duration',
        ],
        'id',
        'title',
        'price',
        'thumbnail',
        'description',
        'level',
        'category',
      ],
      include: [
        {
          model: User,
          as: 'instructer',
          attributes: ['name'],
        },
      ],
    });
  }

  async findCheckOutData(courseId: number) {
    return this.courseModel.findOne({
      where: { id: courseId },

      attributes: [
        'id',
        'title',
        'thumbnail',
        'level',
        'price',
        [
          Sequelize.literal(`(
            SELECT COUNT(*)
            FROM lessons AS lessons
            INNER JOIN Sections AS sections
              ON sections.id = lessons.sectionId
            WHERE sections.courseId = Course.id
          )`),
          'lessonsCount',
        ],
        [
          Sequelize.literal(`(
            SELECT COALESCE(SUM(videos.duration), 0)
            FROM videos AS videos
            INNER JOIN Lessons AS lessons
              ON lessons.id = videos.lessonId
            INNER JOIN Sections AS sections
              ON sections.id = lessons.sectionId
            WHERE sections.courseId = Course.id
          )`),
          'courseDuration',
        ],
        [Sequelize.col('instructer.instructerId'), 'instructorId'],
        [Sequelize.col('instructer.stripeAccountId'), 'stripeAccountId'],

        // User fields
        [Sequelize.col('instructer.user.name'), 'instructorName'],
      ],
      include: [
        {
          model: Instructer,
          as: 'instructer',
          attributes: [],
          required: true,
          include: [
            {
              model: User,
              as: 'user',
              attributes: [],
            },
          ],
        },
      ],
      raw: true,
      // => ex { instructer: { id: 1, name: 'John Doe' } }
    });
  }

  async findAllPublishedCourses(page: number = 1, limit: number = 10) {
    return this.courseModel.findAll({
      where: { status: 'PUBLISHED' },
      offset: (page - 1) * limit,
      attributes: [
        'id',
        'title',
        'description',
        'thumbnail',
        'price',
        'category',
        'avgRating',
        [
          this.sequelize.fn('COUNT', this.sequelize.col('enrollments.id')),
          'num_of_students',
        ],
      ],
      include: [
        {
          model: Instructer,
          as: 'instructer',
          include: [
            {
              model: User,
              attributes: ['id', 'name'],
            },
          ],
        },
        {
          model: Enrollment,
          as: 'enrollments',
          attributes: [],
        },
      ],

      group: [
        'Course.title',
        'instructer.name',
        'Course.description',
        'Course.thumbnail',
        'Course.price',
        'Course.category',
        'Course.avgRating',
        'Course.numOfReviews',
        'Course.id',
        'instructer.id',
      ],
    });
  }

  async findAllPublishedCoursesToHome(limit: number = 10) {
    return this.courseModel.findAll({
      where: { status: 'PUBLISHED' },
      limit,
      order: this.sequelize.random(),
      attributes: [
        'id',
        'title',
        'description',
        'thumbnail',
        'price',
        'category',
        'avgRating',
        [
          this.sequelize.fn('COUNT', this.sequelize.col('enrollments.id')),
          'num_of_students',
        ],
      ],
      include: [
        {
          model: Instructer,
          as: 'instructer',
          include: [
            {
              model: User,
              attributes: ['id', 'name'],
            },
          ],
        },
        {
          model: Enrollment,
          as: 'enrollments',
          attributes: [],
        },
      ],

      group: [
        'Course.title',
        'instructer.name',
        'Course.description',
        'Course.thumbnail',
        'Course.price',
        'Course.category',
        'Course.avgRating',
        'Course.numOfReviews',
        'Course.id',
        'instructer.id',
      ],
    });
  }

  async getCoursesByInstructer(
    instructerId: number,
    page: number = 1,
    limit: number = 4,
  ) {
    return this.courseModel.findAll({
      where: { instructerId },

      offset: (page - 1) * limit,
      limit,

      attributes: [
        'id',
        'title',
        'status',
        'thumbnail',
        'price',
        'category',
        [
          this.sequelize.fn('COUNT', this.sequelize.col('enrollments.id')),
          'num_of_students',
        ],
      ],

      include: [
        {
          model: Enrollment,
          as: 'enrollments',
          attributes: [],
        },
      ],

      group: [
        'Course.id',
        'Course.title',
        'Course.status',
        'Course.thumbnail',
        'Course.price',
        'Course.category',
      ],
    });
  }

  async findAllCoursesToInstructorDashboard(
    instructorId: number,
    page: number = 1,
    limit: number = 4,
  ) {
    return this.courseModel.findAll({
      where: {
        instructerId: instructorId,
      },
      offset: (page - 1) * limit,
      limit,

      attributes: [
        'id',
        'title',
        'status',
        'thumbnail',
        'price',
        'category',
        'avgRating',
        'createdAt',
        'updatedAt',
        'total_duration',

        [
          // get count of students enrolled in the instructor's courses by subQuery
          this.sequelize.literal(`(
            SELECT COUNT(*)
            FROM enrollments AS e
            WHERE e.courseId = Course.id
          )`),
          'num_of_students',
        ],

        [
          // get count of lessons in the instructor's courses by subQuery
          this.sequelize.literal(`(
            SELECT COUNT(*)
            FROM sections AS s
            JOIN lessons AS l ON s.id = l.sectionId
            WHERE s.courseId = Course.id
          )`),
          'num_of_lessons',
        ],
      ],
      raw: true,
    });
  }

  async countOfActiveCoursesByInstructor(instructorId: number) {
    return this.courseModel.count({
      where: { instructerId: instructorId, status: CourseStatus.PUBLISHED },
    });
  }

  async getInformationForCertificate(courseId: number) {
    return this.courseModel.findByPk(courseId, {
      attributes: ['title', 'total_duration'],
      include: [
        {
          model: Instructer,
          as: 'instructor',
          attributes: [],
          required: true,
          include: [
            {
              model: User,
              as: 'user',
              attributes: ['name'],
              required: true,
            },
          ],
        },
      ],
    });
  }
}
