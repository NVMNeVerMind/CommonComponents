import {ChangeDetectorRef, Component, Input} from '@angular/core';
import {Router} from "@angular/router";
import {AuthService} from "../../services/auth/auth.service";
import {NotificationService} from "../../services/notification/notification.service";
import {HttpErrorInterceptor} from "../../utils/http-error.interceptor";
import {Pages} from "../../app-routing.module";

@Component({
    selector: 'app-reset-password',
    templateUrl: './reset-password.component.html',
    standalone: false,
    styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent {
    @Input() styleClass: string = 'teacher';

    protected email: string;
    protected isLoading: boolean = false;

    constructor(
        private readonly router: Router,
        private readonly authService: AuthService,
        private readonly notificationService: NotificationService,
        private readonly httpErrorInterceptor: HttpErrorInterceptor,
        private readonly cdr: ChangeDetectorRef,
    ) {
        this.email = this.emailFromLoginPage();
    }

    // history.state survives a reload and back/forward, so only trust it on an in-app navigation
    private emailFromLoginPage(): string {
        const navigation = this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation;
        if (navigation?.trigger !== 'imperative' || !navigation.previousNavigation) return '';
        const email = navigation.extras.state?.['email'];
        return typeof email === 'string' ? email : '';
    }

    reset() {
        if (this.email.trim().length == 0) {
            this.notificationService.notify('Veuillez entrer un email valide', true);
            return;
        }
        this.isLoading = true;
        this.authService.resetPassword(this.email).subscribe({
            next: (_) => {
                this.notificationService.notify('Un email de réinitialisation de mot de passe vous a été envoyé');
                this.router.navigate(['/' + Pages.landing])
                this.cdr.detectChanges();
            },
            error: (err) => {
                this.httpErrorInterceptor.interceptError(err);
                this.isLoading = false;
                this.cdr.detectChanges();
            }
        });
    }
}
