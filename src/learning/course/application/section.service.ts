import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateSectionDto } from '../presentation/dto/section.dto';
import {
  CourseRepository,
  SectionRepository,
} from '../infrastructure/persistence/sequelize';

@Injectable()
export class SectionService {
  constructor(
    private readonly sectionRepository: SectionRepository,
    private readonly courseRepository: CourseRepository,
  ) {}

  async create(
    instructerId: number,
    courseId: number,
    sectionDto: CreateSectionDto,
  ) {
    const course = await this.courseRepository.findCourseToSection(
      courseId,
      instructerId,
    );
    if (!course) throw new NotFoundException('course not found');

    const section = await this.sectionRepository.create(sectionDto, courseId);

    return section;
  }
}
