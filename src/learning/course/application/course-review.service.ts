import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { PromiseAll } from 'src/common/functions/handle.promise.all';
import { Action } from '../domain/enums/approv-enum';
import { EVENT_EMITTER2 } from '../domain/consts';
import type { IPushCourseEvent } from '../domain/interface/event.emitter';
import { CourseRepository } from '../infrastructure/persistence/sequelize';
import { updateCourseStatusDto } from '../presentation/dto/create-course.dto';
import { StripeGateway } from 'src/payment/infrastructure/stripe/stripe.payment.gateway';
import { InstructerService } from 'src/instructer/instructer.service';

@Injectable()
export class CourseReviewService {
  constructor(
    @InjectConnection() private sequlize: Sequelize,
    private readonly courseRepository: CourseRepository,
    private readonly instructerService: InstructerService,
    private readonly stripeGateway: StripeGateway,
    @Inject(EVENT_EMITTER2) private readonly pushCourseEvent: IPushCourseEvent,
  ) {}
  async sendCourseForReview(
    courseId: number,
    instructorId: number,
    email: string,
  ) {
    const [courseEntity, states] = await PromiseAll([
      this.courseRepository.getCourseEntity(courseId),
      this.courseRepository.getCourseState(courseId),
    ]);
    courseEntity.check(states);

    const stripeAccountId =
      await this.instructerService.chackStripeAccoundIdExist(instructorId);

    await this.stripeGateway.checkAccountCapability(stripeAccountId);

    const status = courseEntity.updateStatusToPending();
    await this.courseRepository.updateStatus(courseId, status);

    this.pushCourseEvent.emit('course.review', {
      title: courseEntity.getTitle(),
      email,
      instructorId,
    });
    return;
  }

  async updateCourseStatus(
    courseId: number,
    dto: updateCourseStatusDto,
  ): Promise<{
    name: string;
    payload: {
      instructerId: number;
      title: string;
      email: string;
      reason?: string | null;
    };
  }> {
    const [course, instructerData] = await PromiseAll([
      this.courseRepository.getCourseEntity(courseId),
      this.courseRepository.getCourseStatusByInstructerIdAndCourseId(courseId),
    ]);

    if (!course || !instructerData)
      throw new NotFoundException('not valid data');

    const event = await this.sequlize.transaction(async (transaction) => {
      if (dto.action === Action.REJECT) {
        course.changeStatusToRejected();
        await this.courseRepository.updateStatus(
          courseId,
          course.getStatus(),
          transaction,
        );

        await this.courseRepository.createCourseReject(
          courseId,
          dto.reason,
          transaction,
        );

        return {
          name: 'course.rejected',
          payload: {
            instructerId: instructerData.instructor.user.id,
            title: course.getTitle(),
            email: instructerData.instructor.user.email,
            reason: dto.reason,
          },
        };
      }

      course.updateStatusToPublish();

      await this.courseRepository.updateStatus(
        courseId,
        course.getStatus(),
        transaction,
      );
      await this.courseRepository.deleteReasonOfReject(courseId, transaction);

      return {
        name: 'course.published',
        payload: {
          title: course.getTitle(),
          email: instructerData.instructor.user.email,
          instructerId: instructerData.instructor.user.id,
        },
      };
    });

    this.pushCourseEvent.emit(event.name, event.payload);

    return event;
  }
}
