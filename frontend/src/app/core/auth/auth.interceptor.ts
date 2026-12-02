import {
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL, AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const apiBaseUrl = inject(API_BASE_URL);
  const accessToken = inject(AuthService).getAccessToken();

  if (
    !accessToken ||
    (request.url !== apiBaseUrl && !request.url.startsWith(`${apiBaseUrl}/`))
  ) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${accessToken}` },
    }),
  );
};
