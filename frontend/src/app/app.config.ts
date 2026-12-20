import { APP_INITIALIZER, ApplicationConfig, inject, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.service';
import { BackService } from './core/back.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'disabled', anchorScrolling: 'enabled' })),
    // Scrolling (except to #anchors) and the back button
    { provide: APP_INITIALIZER, multi: true, useFactory: () => { const back = inject(BackService); return () => { history.scrollRestoration = 'manual'; back.start(); }; } },
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
