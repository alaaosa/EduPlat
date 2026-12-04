import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PromiseAll } from 'src/common/functions/handle.promise.all';
import { EnrollmentRepository } from '../../../enrollment/repo/enrollment.repo';
import { ExamRepository } from 'src/assessment/infrastructure/repo/exam.repo';
import { ExamTypes } from 'src/assessment/domain/shared/enum/types-of-exam';
import { EnrollmentRedis } from '../../../enrollment/redis/handle.course';
import { CourseRepository } from '../infrastructure/persistence/sequelize';
import { CourseStatus } from '../domain/enums';

@Injectable()
export class CourseStudentViewService {
  constructor(
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly courseRepository: CourseRepository,
    private readonly examRepository: ExamRepository,
    private readonly redisCourse: EnrollmentRedis,
  ) {}
  async getCoursePreview(courseId: number, userId: number) {
    // const courseExist =
    //   await this.courseRepository.findForPreviewById(courseId);
    // if (!courseExist) throw new NotFoundException('Course not found');

    // set isEnrolled in cache when user complete payment process for course
    let isEnrolled =
      (await this.redisCourse.getIsEnrolled(userId, courseId)) === 'true';

    // ensure that user is enrolled or not from db
    if (!isEnrolled) {
      isEnrolled = await this.enrollmentRepo.findByCourseIdAndUserId(
        courseId,
        userId,
      );

      if (!isEnrolled) throw new ForbiddenException('not allowed for you !! ');

      // set userId in redis for 7 days
      await this.redisCourse.setIsEnrolled(userId, courseId);
    }
    //coursePreview => contains all sections ('id' , 'title' , 'description')
    // and lessons ("id" , "type" , "decription")

    const [coursePreview, finalExam] = await PromiseAll([
      this.courseRepository.coursePreview(courseId),
      this.examRepository.findExamDetails(courseId, ExamTypes.FINAL, userId),
    ]);

    if (!coursePreview || !finalExam)
      throw new NotFoundException('content not found');

    const allowed = [
      CourseStatus.ARCHIVED,
      CourseStatus.DELETED,
      CourseStatus.PUBLISHED,
    ];

    //if user enrolled in course and course is not published(archieved) then allow to view the course preview
    // ensure that users enrolled have access on the courses

    if (!allowed.includes(coursePreview.status))
      throw new BadRequestException('not allowed to view this course');

    return {
      coursePreview,
      finalExam,
    };
  }
}
