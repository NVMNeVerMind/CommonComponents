import {ChangeDetectorRef, Component, OnInit} from '@angular/core';
import {AuthService} from "../../services/auth/auth.service";
import {HttpErrorInterceptor} from "../../utils/http-error.interceptor";
import {isWrongCredentials} from "../http-error/error-message";
import {Router} from "@angular/router";
import {Pages} from "../../app-routing.module";

@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
    standalone: false,
})
export class ProfileComponent implements OnInit {
    fullName: string = '';
    email: string = '';

    // Password change form
    currentPassword: string = '';
    newPassword: string = '';
    confirmPassword: string = '';

    showCurrentPassword: boolean = false;
    showNewPassword: boolean = false;
    showConfirmPassword: boolean = false;

    isLoading: boolean = false;
    successMessage: string = '';
    errorMessage: string = '';

    constructor(
        private readonly authService: AuthService,
        private readonly httpErrorInterceptor: HttpErrorInterceptor,
        private readonly router: Router,
        private readonly cdr: ChangeDetectorRef,
    ) {
    }

    ngOnInit() {
        this.fullName = this.authService.getFullName();
        this.email = this.authService.getEmail();
    }

    protected toggleCurrentPassword() {
        this.showCurrentPassword = !this.showCurrentPassword;
    }

    protected toggleNewPassword() {
        this.showNewPassword = !this.showNewPassword;
    }

    protected toggleConfirmPassword() {
        this.showConfirmPassword = !this.showConfirmPassword;
    }

    protected clearMessages() {
        this.successMessage = '';
        this.errorMessage = '';
    }

    private validateForm(): boolean {
        this.clearMessages();

        if (!this.currentPassword) {
            this.errorMessage = 'Veuillez entrer votre mot de passe actuel';
            return false;
        }

        if (!this.newPassword) {
            this.errorMessage = 'Veuillez entrer un nouveau mot de passe';
            return false;
        }

        if (this.newPassword.length < 8) {
            this.errorMessage = 'Le nouveau mot de passe doit contenir au moins 8 caractères';
            return false;
        }

        if (this.newPassword !== this.confirmPassword) {
            this.errorMessage = 'Les mots de passe ne correspondent pas';
            return false;
        }

        if (this.currentPassword === this.newPassword) {
            this.errorMessage = 'Le nouveau mot de passe doit être différent de l\'ancien';
            return false;
        }

        return true;
    }

    protected changePassword() {
        if (!this.validateForm()) {
            return;
        }

        this.isLoading = true;
        this.clearMessages();

        this.authService.changePassword(this.currentPassword, this.newPassword).subscribe({
            next: () => {
                this.isLoading = false;
                this.successMessage = 'Mot de passe modifié avec succès';
                this.currentPassword = '';
                this.newPassword = '';
                this.confirmPassword = '';
                this.cdr.detectChanges();
            },
            error: (error) => {
                this.isLoading = false;
                if (isWrongCredentials(error)) {
                    this.errorMessage = 'Mot de passe actuel incorrect';
                } else {
                    this.httpErrorInterceptor.interceptError(error);
                }
                this.cdr.detectChanges();
            }
        });
    }

    protected sendPasswordReset() {
        this.clearMessages();
        this.authService.resetPassword(this.email).subscribe({
            next: () => {
                this.successMessage = 'Un email de réinitialisation vous a été envoyé.';
                this.cdr.detectChanges();
            },
            error: (error) => {
                this.httpErrorInterceptor.interceptError(error, undefined, "L'email n'a pas pu être envoyé. Réessayez plus tard.");
                this.cdr.detectChanges();
            }
        });
    }

    protected goBack() {
        this.router.navigate(['/' + Pages.home]);
    }
}

