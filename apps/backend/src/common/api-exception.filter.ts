import {
  ArgumentsHost,
  Catch,
  HttpException,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);
  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const statusCode = error instanceof HttpException ? error.getStatus() : 500;
    let message: string | string[] = 'Une erreur interne est survenue.';
    if (error instanceof HttpException) {
      const body = error.getResponse();
      if (typeof body === 'string') message = body;
      else if (
        'message' in body &&
        (typeof body.message === 'string' || Array.isArray(body.message))
      )
        message = body.message;
    } else
      this.logger.error(
        error instanceof Error ? error.message : 'Erreur interne',
      );
    response.status(statusCode).json({ success: false, message, statusCode });
  }
}
