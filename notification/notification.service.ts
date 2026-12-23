import {Injectable} from '@angular/core';
import {ExternalToast, toast} from 'ngx-sonner';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  notify(message: string, isWarning: boolean = false) {
    if (isWarning) {
      this.notifyError(message);
    } else {
      toast.success('Succès', this.options(message));
    }
  }

  notifyError(message: string) {
    // Same id for the same text, so parallel requests failing together show one notification
    toast.error('Erreur', {...this.options(message), id: message});
  }

  notifyInfo(message: string) {
    toast('Information', this.options(message));
  }

  private options(description: string): ExternalToast {
    return {description, action: {label: 'Ok', onClick: () => {}}};
  }
}
