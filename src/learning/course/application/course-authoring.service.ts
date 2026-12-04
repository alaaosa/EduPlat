import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import slug from 'slug';
import { PromiseAll } from 'src/common/functions/handle.promise.all';
import { CourseRepository } from '../infrastructure/persistence/sequelize';
import {
  AddPriceDTO,
  CreateCourseDto,
} from '../presentation/dto/create-course.dto';
import { CourseStatus } from '../domain/enums';

@Injectable()
export class CourseAuthoringService {
  constructor(
    @InjectConnection() private sequlize: Sequelize,
    private readonly courseRepository: CourseRepository,
  ) {}
  async saveAsDraft(dto: CreateCourseDto, instructorId: number) {
    const {
      title,
      description,
      image,
      language,
      category,
      level,
      requirements,
      audiences,
      goals,
    } = dto;

    if (!title) {
      throw new BadRequestException('Course title is required');
    }
    await this.validateCourseTitle(title, instructorId);

    const course = await this.sequlize.transaction(async (transaction) => {
      const coursePayload = {
        title,
        slug: slug(title),
        instructerId: instructorId,
        status: CourseStatus.DRAFT,
        description,
        thumbnail: image.url,
        public_id: image.public_id,
        language,
        category,
        level,
      };

      const createdCourse = await this.courseRepository.create(
        coursePayload,
        transaction,
      );

      await PromiseAll([
        this.courseRepository.createRequirements(
          requirements,
          createdCourse.id,
          transaction,
        ),
        this.courseRepository.createAudiences(
          audiences,
          createdCourse.id,
          transaction,
        ),
        this.courseRepository.createGoals(goals, createdCourse.id, transaction),
      ]);

      return createdCourse;
    });

    return course;
  }

  async addPrice(instructerId: number, courseId: number, dto: AddPriceDTO) {
    await this.courseRepository.createPrice(
      courseId,
      { price: dto.price },
      instructerId,
    );
  }

  private async validateCourseTitle(title: string, instructorId: number) {
    if (!title) {
      throw new BadRequestException('Course title is required');
    }

    const titleExist = await this.courseRepository.existsByTitleAndInstructor(
      title,
      instructorId,
    );

    if (titleExist) {
      throw new ConflictException(
        'A course with this title already exists for this instructor',
      );
    }

    return true;
  }
}
