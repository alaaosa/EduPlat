import { Module } from '@nestjs/common';
import { CourseModule } from './course/course.module';
import { ReviewModule } from '../review/review.module';
import { EnrollmentModule as PaymentEnrollmentModule } from '../enrollment/enrollment.module';

@Module({
  imports: [
    CourseModule,
    PaymentEnrollmentModule,
    ReviewModule,
  ],
  providers: [],
  exports: [],
})
export class LearningModule {}
