import {Directive, EventEmitter, inject, NgZone, OnDestroy, OnInit, Output} from '@angular/core';
import {DOCUMENT} from '@angular/common';
import {CdkConnectedOverlay, ConnectedPosition, Overlay} from '@angular/cdk/overlay';
import {hasModifierKey} from '@angular/cdk/keycodes';
import {Subscription} from 'rxjs';

const DROPDOWN_POSITIONS: ConnectedPosition[] = [
  {originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4},
  {originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4},
  {originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4},
  {originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4},
];

@Directive({
  selector: '[appDropdownOverlay]',
  standalone: false,
})
export class DropdownOverlayDirective implements OnInit, OnDestroy {
  @Output() dismissed = new EventEmitter<void>();

  private readonly connectedOverlay = inject(CdkConnectedOverlay);
  private readonly document = inject(DOCUMENT);
  private readonly ngZone = inject(NgZone);
  private readonly subscriptions = new Subscription();
  private readonly reposition = () => this.connectedOverlay.overlayRef?.updatePosition();

  constructor() {
    this.connectedOverlay.positions = DROPDOWN_POSITIONS;
    this.connectedOverlay.scrollStrategy = inject(Overlay).scrollStrategies.reposition();
    this.connectedOverlay.viewportMargin = 8;
    this.connectedOverlay.disableClose = true;
  }

  ngOnInit(): void {
    this.subscriptions.add(this.connectedOverlay.overlayOutsideClick.subscribe(() => this.dismissed.emit()));
    this.subscriptions.add(this.connectedOverlay.overlayKeydown.subscribe(event => {
      if (event.key === 'Escape' && !hasModifierKey(event)) {
        event.preventDefault();
        this.dismissed.emit();
      }
    }));
    // CDK only tracks document scroll; app layouts scroll inside nested containers.
    this.subscriptions.add(this.connectedOverlay.attach.subscribe(() =>
      this.ngZone.runOutsideAngular(() => this.document.addEventListener('scroll', this.reposition, true))));
    this.subscriptions.add(this.connectedOverlay.detach.subscribe(() =>
      this.document.removeEventListener('scroll', this.reposition, true)));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.document.removeEventListener('scroll', this.reposition, true);
  }
}
