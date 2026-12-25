import {HttpContext, HttpContextToken, HttpInterceptorFn} from '@angular/common/http';
import {inject} from '@angular/core';
import {map, retry, throwError} from 'rxjs';
import {isUnavailable, MaintenanceService} from './maintenance.service';

const IS_READ = new HttpContextToken(() => false);

/** Marks a request that only reads data although its method is not GET. */
export const readRequest = () => new HttpContext().set(IS_READ, true);

/** Holds failed requests while the maintenance page is open, then replays reads and fails the others. */
export const maintenanceInterceptor: HttpInterceptorFn = (request, next) => {
  const maintenance = inject(MaintenanceService);
  if (!request.url.startsWith(maintenance.apiUrl)) return next(request);
  const isRead = request.method === 'GET' || request.context.get(IS_READ);

  return next(request).pipe(retry({
    delay: error => {
      if (!isUnavailable(error)) return throwError(() => error);
      return maintenance.waitForEnd().pipe(map(hasEnded => {
        if (hasEnded && isRead) return;
        throw error;
      }));
    },
  }));
};
