import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Course } from '../models/course.entity';
import { Section } from '../models/section.entity';
import { Sequelize } from 'sequelize';
import { CourseRequirement } from 'src/learning/course/infrastructure/persistence/models/course_items/course.requirements';
import { CourseGoal } from 'src/learning/course/infrastructure/persistence/models/course_items/course.goal';
import { CourseAudience } from 'src/learning/course/infrastructure/persistence/models/course_items/course.audience';
import { CourseReject } from '../models/course.reject';

@Injectable()
export abstract class CourseRepositoryBase {
  protected readonly courseRelations = [
    {
      model: Section,
    },
  ];

  constructor(
    @InjectModel(Course)
    protected readonly courseModel: typeof Course,
    @InjectModel(CourseRequirement)
    protected readonly requirementModel: typeof CourseRequirement,
    @InjectModel(CourseAudience)
    protected readonly audienceModel: typeof CourseAudience,
    @InjectModel(CourseGoal)
    protected readonly goalModel: typeof CourseGoal,
    @InjectModel(CourseReject)
    protected readonly courseRejectModel: typeof CourseReject,
    @InjectConnection() protected readonly sequelize: Sequelize,
  ) {}
}
