import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  Response<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const url = request.url;

    // Determine message based on method and endpoint
    let message = 'Operation successful';

    if (method === 'POST') {
      if (url.includes('/events')) {
        message = 'Event added successfully';
      } else if (url.includes('/complete')) {
        message = 'Session completed successfully';
      } else if (url.includes('/sessions')) {
        message = 'Session created successfully';
      }
    } else if (method === 'GET') {
      message = 'Session retrieved successfully';
    }

    return next.handle().pipe(
      map((data) => ({
        success: true,
        message,
        data,
      })),
    );
  }
}
