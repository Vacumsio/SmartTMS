import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
} from '@nestjs/common';
import { MulterError } from 'multer';
import type { Response } from 'express';

@Catch(MulterError)
export class MulterExceptionFilter implements ExceptionFilter {
  catch(exception: MulterError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    console.error('=== Multer Error ===');
    console.error('Error code:', exception.code);
    console.error('Error message:', exception.message);
    console.error('Full error:', exception);
    console.error('====================');

    let message = 'File upload failed';

    if (exception.code === 'LIMIT_FILE_SIZE') {
      message = 'File size exceeds 10 MB limit';
    } else if (exception.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field';
    }

    response.status(400).json({
      statusCode: 400,
      message,
      error: 'Bad Request',
    });
  }
}
