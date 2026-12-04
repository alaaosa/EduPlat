import { Injectable } from '@nestjs/common';
import {
  AddPriceDTO,
  CreateCourseDto,
  updateCourseStatusDto,
} from '../presentation/dto/create-course.dto';
import { CourseAuthoringService } from './course-authoring.service';
import { CourseReviewService } from './course-review.service';
import { CourseCatalogService } from './course-catalog.service';
import { CourseStudentViewService } from './course-student-view.service';
import { CourseLifecycleService } from './course-lifecycle.service';

@Injectable()
export class CourseService {
  constructor(
    private readonly authoringService: CourseAuthoringService,
    private readonly reviewService: CourseReviewService,
    private readonly catalogService: CourseCatalogService,
    private readonly studentViewService: CourseStudentViewService,
    private readonly lifecycleService: CourseLifecycleService,
  ) {}

  saveAsDraft(dto: CreateCourseDto, instructorId: number) {
    return this.authoringService.saveAsDraft(dto, instructorId);
  }

  addPrice(instructerId: number, courseId: number, dto: AddPriceDTO) {
    return this.authoringService.addPrice(instructerId, courseId, dto);
  }

  asyncCourses() {
    return this.catalogService.asyncCourses();
  }

  sendCourseForReview(courseId: number, instructorId: number, email: string) {
    return this.reviewService.sendCourseForReview(
      courseId,
      instructorId,
      email,
    );
  }

  updateCourseStatus(courseId: number, dto: updateCourseStatusDto) {
    return this.reviewService.updateCourseStatus(courseId, dto);
  }

  getAllPublishedCourses(page: number = 1, limit: number = 10) {
    return this.catalogService.getAllPublishedCourses(page, limit);
  }

  getCoursesByInstructer(
    page: number = 1,
    limit: number = 4,
    instructerId: number,
  ) {
    return this.catalogService.getCoursesByInstructer(
      page,
      limit,
      instructerId,
    );
  }

  getCoursePreview(courseId: number, userId: number) {
    return this.studentViewService.getCoursePreview(courseId, userId);
  }

  deleteCourse(courseId: number, instructerId: number) {
    return this.lifecycleService.deleteCourse(courseId, instructerId);
  }

  getAllCoursesToHome() {
    return this.catalogService.getAllCoursesToHome();
  }
}
