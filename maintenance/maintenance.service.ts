import {HttpBackend, HttpClient, HttpErrorResponse} from '@angular/common/http';
import {inject, Injectable, InjectionToken, signal} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import {
  catchError,
  defer,
  exhaustMap,
  filter,
  finalize,
  interval,
  map,
  merge,
  Observable,
  of,
  ReplaySubject,
  share,
  Subject,
  Subscription,
  switchMap,
  take,
  timeout,
} from 'rxjs';
import {NETWORK_ERROR} from '../http-error/error-messages';

export const MAINTENANCE_API_URL = new InjectionToken<string>('MAINTENANCE_API_URL');

export const CHECK_INTERVAL_MS = 10_000;
export const CHECK_TIMEOUT_MS = 4_000;

const UNAVAILABLE_STATUSES = [NETWORK_ERROR, 502, 503, 504];

export function isUnavailable(error: unknown): boolean {
  return error instanceof HttpErrorResponse && UNAVAILABLE_STATUSES.includes(error.status);
}

@Injectable({providedIn: 'root'})
export class MaintenanceService {
  readonly apiUrl = inject(MAINTENANCE_API_URL);
  readonly isActive = signal(false);
  readonly isChecking = signal(false);

  private readonly router = inject(Router);
  // Skips the interceptors: a failed check must not start another one
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly manualChecks = new Subject<void>();
  private readonly closed = new Subject<void>();
  private pendingCheck?: Observable<boolean>;
  private polling?: Subscription;

  constructor() {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.isActive() && this.isForbiddenHere()) this.close();
      });
  }

  /** Emits false if there is no maintenance, or true once the maintenance page has closed. */
  waitForEnd(): Observable<boolean> {
    if (this.isForbiddenHere()) return of(false);
    if (this.isActive()) return this.nextClosing();
    return this.isApiDown().pipe(switchMap(isDown => {
      if (!isDown || this.isForbiddenHere()) return of(false);
      this.open();
      return this.nextClosing();
    }));
  }

  checkNow() {
    this.manualChecks.next();
  }

  private open() {
    if (this.isActive()) return;
    this.isActive.set(true);
    this.polling = merge(interval(CHECK_INTERVAL_MS), this.manualChecks).pipe(
      exhaustMap(() => this.isApiDown()),
      filter(isDown => !isDown),
      take(1),
    ).subscribe(() => this.close());
  }

  private close() {
    this.polling?.unsubscribe();
    this.isActive.set(false);
    this.closed.next();
  }

  private nextClosing(): Observable<boolean> {
    return this.closed.pipe(take(1), map(() => true));
  }

  private isForbiddenHere(): boolean {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return !!route.data['noMaintenance'];
  }

  private isApiDown(): Observable<boolean> {
    return this.pendingCheck ??= defer(() => {
      this.isChecking.set(true);
      return navigator.onLine ? this.probeApi() : of(false);
    }).pipe(
      finalize(() => {
        this.pendingCheck = undefined;
        this.isChecking.set(false);
      }),
      share({connector: () => new ReplaySubject(1)}),
    );
  }

  private probeApi(): Observable<boolean> {
    return this.http.get(`${this.apiUrl}/`, {responseType: 'text'}).pipe(
      timeout(CHECK_TIMEOUT_MS),
      map(() => false),
      catchError(error => error instanceof HttpErrorResponse && !isUnavailable(error) ? of(false) : this.isSiteReachable()),
    );
  }

  // navigator.onLine stays true on a network without internet access
  private isSiteReachable(): Observable<boolean> {
    return this.http.head(document.baseURI, {headers: {'Cache-Control': 'no-cache'}, responseType: 'text'}).pipe(
      timeout(CHECK_TIMEOUT_MS),
      map(() => true),
      catchError(error => of(error instanceof HttpErrorResponse && error.status !== NETWORK_ERROR)),
    );
  }
}
