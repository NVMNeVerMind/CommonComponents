import {inject} from '@angular/core';
import {Router} from '@angular/router';
import {Pages} from '../../app-routing.module';
import {AuthService} from '../../services/auth/auth.service';
import {NotificationService} from '../notification/notification.service';
import {errorStatus, pickErrorMessage, readErrorBody} from './error-message';
import {ErrorMessages, SESSION_EXPIRED_MESSAGE} from './error-messages';

export abstract class HttpErrorHandler {
  protected readonly notificationService = inject(NotificationService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected abstract readonly messages: ErrorMessages;

  interceptError(error: any, handler: (error: any) => void = () => {}, actionMessage: string = '') {
    if (errorStatus(error) === 401) {
      this.expireSession();
      return;
    }
    this.notifyFailure(error, actionMessage);
    handler(error);
  }

  reportError(error: any, actionMessage: string = '') {
    this.interceptError(error, undefined, actionMessage);
  }

  protected notifyFailure(error: any, actionMessage: string) {
    readErrorBody(error, body => this.notificationService.notifyError(
      pickErrorMessage(errorStatus(error), body, actionMessage, this.messages),
    ));
  }

  private expireSession() {
    this.authService.logout();
    this.router.navigateByUrl('/' + Pages.login);
    this.notificationService.notifyError(SESSION_EXPIRED_MESSAGE);
  }
}
