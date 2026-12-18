import { registerLocaleData } from '@angular/common';
import localeKn from '@angular/common/locales/kn';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

registerLocaleData(localeKn, 'kn');

bootstrapApplication(AppComponent, appConfig).catch(err => console.error(err));
