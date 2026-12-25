import {A11yModule} from '@angular/cdk/a11y';
import {Component, inject, OnInit} from '@angular/core';
import {HlmButtonDirective} from '@spartan-ng/ui-button-helm';
import {MaintenanceService} from './maintenance.service';

@Component({
  selector: 'app-maintenance',
  imports: [A11yModule, HlmButtonDirective],
  templateUrl: './maintenance.component.html',
  host: {class: 'absolute'},
})
export class MaintenanceComponent implements OnInit {
  protected readonly maintenance = inject(MaintenanceService);

  ngOnInit() {
    this.maintenance.waitForEnd().subscribe();
  }
}
