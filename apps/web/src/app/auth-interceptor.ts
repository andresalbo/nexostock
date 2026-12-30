import type { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('nexostock-token');
  const authenticatedRequest = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authenticatedRequest).pipe(
    catchError((error) => {
      if (error.status === 401 && token && !req.url.endsWith('/auth/login')) {
        localStorage.removeItem('nexostock-token');
        location.reload();
      }
      return throwError(() => error);
    }),
  );
};
