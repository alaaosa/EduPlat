import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Request } from 'express';
import { EnrollmentRepository } from 'src/enrollment/repo/enrollment.repo';

@Injectable()
export class EnrolleGuard implements CanActivate {
  constructor(private readonly enrollmentRepository: EnrollmentRepository) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest() as Request;

    const courseId = Number(req.params.courseId);
    const userId = Number(req.user.id);

    if (!courseId || !userId)
      throw new NotFoundException('some params not found');

    const isEnrolled = await this.enrollmentRepository.findByCourseIdAndUserId(
      courseId,
      userId,
    );

    if (!isEnrolled) throw new ForbiddenException("can't access this process");

    return true;
  }
}
