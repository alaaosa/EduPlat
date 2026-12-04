import { Injectable, NotFoundException } from '@nestjs/common';
import { MeilisearchService } from 'src/meilisearch/meilisearch.service';
import { CourseRepository } from '../infrastructure/persistence/sequelize';

@Injectable()
export class CourseCatalogService {
  constructor(
    private readonly meilisearchService: MeilisearchService,
    private readonly courseRepository: CourseRepository,
  ) {}
  async asyncCourses() {
    const courses = await this.courseRepository.syncAllCourses();
    const searchableCourses = courses.map((course) => {
      const data = course;

      return {
        id: course.id,
        title: data.title,
        price: course.price,
        thumbnail: course.thumbnail,
        description: course.description,
        level: course.level,
        category: course.category,
        instructer_name: course.instructor.user.name,
        course_duration: course['course_duration'] as number,
      };
    });

    const index = this.meilisearchService.getIndex('courses');

    await index.addDocuments(searchableCourses);
  }

  async getAllPublishedCourses(page: number = 1, limit: number = 10) {
    const courses = await this.courseRepository.findAllPublishedCourses(
      page,
      limit,
    );
    if (courses.length === 0)
      throw new NotFoundException('No published courses available');

    return courses;
  }

  async getCoursesByInstructer(
    page: number = 1,
    limit: number = 4,
    instructerId: number,
  ) {
    const courses = await this.courseRepository.getCoursesByInstructer(
      instructerId,
      page,
      limit,
    );
    if (courses.length === 0)
      throw new NotFoundException('No courses available for this instructer');

    return courses;
  }

  async getAllCoursesToHome() {
    const courses = await this.courseRepository.findAllPublishedCoursesToHome();
    return courses;
  }
}
