import {HttpClient, provideHttpClient, withInterceptors} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {Component} from '@angular/core';
import {ComponentFixture, fakeAsync, TestBed, tick} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {MaintenanceComponent} from './maintenance.component';
import {maintenanceInterceptor, readRequest} from './maintenance.interceptor';
import {CHECK_INTERVAL_MS, CHECK_TIMEOUT_MS, MAINTENANCE_API_URL} from './maintenance.service';

const API = 'https://api.test';
const HEALTH = `${API}/`;
const PAGE_TITLE = 'Maintenance en cours';

@Component({template: ''})
class BlankComponent {}

describe('Maintenance page', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: Router;
  let fixture: ComponentFixture<MaintenanceComponent>;
  let isOnline: jasmine.Spy;
  let next: jasmine.Spy;
  let error: jasmine.Spy;

  beforeEach(() => {
    isOnline = spyOnProperty(navigator, 'onLine').and.returnValue(true);
    next = jasmine.createSpy('next');
    error = jasmine.createSpy('error');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([maintenanceInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          {path: 'list', component: BlankComponent},
          {path: 'exam', component: BlankComponent, data: {noMaintenance: true}},
        ]),
        {provide: MAINTENANCE_API_URL, useValue: API},
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  const isShown = () => {
    fixture.detectChanges();
    return fixture.nativeElement.textContent.includes(PAGE_TITLE);
  };
  const failWith = (url: string, status: number) => status === 0
    ? backend.expectOne(url).error(new ProgressEvent('error'))
    : backend.expectOne(url).flush(null, {status, statusText: 'Failure'});
  const answerHealth = () => backend.expectOne(HEALTH).flush('{"status":"OK"}');
  const failHealth = (siteStatus = 200) => {
    failWith(HEALTH, 0);
    const site = backend.expectOne({method: 'HEAD', url: document.baseURI});
    if (siteStatus === 0) site.error(new ProgressEvent('error'));
    else site.flush(null, {status: siteStatus, statusText: 'Site'});
  };
  const openSite = (url = '/list') => {
    router.navigateByUrl(url);
    tick();
    fixture = TestBed.createComponent(MaintenanceComponent);
    fixture.detectChanges();
  };
  const openHealthySite = (url = '/list') => {
    openSite(url);
    if (url !== '/exam') answerHealth();
  };
  const read = () => http.get(`${API}/exams`).subscribe({next, error});
  const save = () => http.post(`${API}/exams`, {}).subscribe({next, error});
  const showPage = () => {
    read();
    failWith(`${API}/exams`, 0);
    failHealth();
    expect(isShown()).toBeTrue();
  };

  const recover = () => {
    tick(CHECK_INTERVAL_MS);
    answerHealth();
    backend.match(request => request.url !== HEALTH);
    expect(isShown()).toBeFalse();
  };

  afterEach(() => backend.verify());

  [0, 502, 503, 504].forEach(status => {
    it(`opens after a ${status} when the API check fails too, without passing the error on`, fakeAsync(() => {
      openHealthySite();
      read();
      failWith(`${API}/exams`, status);
      expect(isShown()).toBeFalse();

      failHealth();

      expect(isShown()).toBeTrue();
      expect(fixture.nativeElement.querySelector('button').textContent).toContain('Réessayer');
      expect(error).not.toHaveBeenCalled();
      recover();
    }));

    it(`stays closed after a ${status} when the API check succeeds`, fakeAsync(() => {
      openHealthySite();
      read();
      failWith(`${API}/exams`, status);
      answerHealth();

      expect(isShown()).toBeFalse();
      expect(error).toHaveBeenCalledOnceWith(jasmine.objectContaining({status}));
    }));
  });

  [400, 401, 403, 404, 409, 500].forEach(status => {
    it(`passes a ${status} on at once, without checking the API`, fakeAsync(() => {
      openHealthySite();
      read();
      failWith(`${API}/exams`, status);

      expect(error).toHaveBeenCalledOnceWith(jasmine.objectContaining({status}));
      expect(isShown()).toBeFalse();
    }));
  });

  it('counts a refused check as an answer of the API', fakeAsync(() => {
    openHealthySite();
    read();
    failWith(`${API}/exams`, 503);
    failWith(HEALTH, 429);

    expect(isShown()).toBeFalse();
    expect(error).toHaveBeenCalledTimes(1);
  }));

  it('opens when the API check gets no answer in time', fakeAsync(() => {
    openHealthySite();
    read();
    failWith(`${API}/exams`, 504);
    const check = backend.expectOne(HEALTH);
    tick(CHECK_TIMEOUT_MS);
    expect(check.cancelled).toBeTrue();
    backend.expectOne(document.baseURI).flush(null);

    expect(isShown()).toBeTrue();
    recover();
  }));

  it('stays closed when the browser is offline', fakeAsync(() => {
    openHealthySite();
    isOnline.and.returnValue(false);
    read();
    failWith(`${API}/exams`, 0);

    expect(isShown()).toBeFalse();
    expect(error).toHaveBeenCalledOnceWith(jasmine.objectContaining({status: 0}));
  }));

  it('stays closed when the site itself cannot be reached either', fakeAsync(() => {
    openHealthySite();
    read();
    failWith(`${API}/exams`, 0);
    failHealth(0);

    expect(isShown()).toBeFalse();
    expect(error).toHaveBeenCalledTimes(1);
  }));

  it('closes when the connection of the user is cut', fakeAsync(() => {
    openHealthySite();
    showPage();
    isOnline.and.returnValue(false);
    tick(CHECK_INTERVAL_MS);
    failWith(`${API}/exams`, 0);

    expect(isShown()).toBeFalse();
    expect(error).toHaveBeenCalledTimes(1);
  }));

  it('opens with the site when the API is already down', fakeAsync(() => {
    openSite();
    failHealth();

    expect(isShown()).toBeTrue();
    recover();
  }));

  it('shares one check between requests that fail together', fakeAsync(() => {
    openHealthySite();
    read();
    http.get(`${API}/classes`).subscribe({next, error});
    failWith(`${API}/exams`, 0);
    failWith(`${API}/classes`, 0);
    failHealth();

    expect(isShown()).toBeTrue();
    recover();
  }));

  it('checks every 10 seconds, one call at a time, and stops once the API is back', fakeAsync(() => {
    openHealthySite();
    showPage();

    tick(CHECK_INTERVAL_MS - 1);
    backend.expectNone(HEALTH);
    tick(1);
    fixture.componentInstance['maintenance'].checkNow();
    failHealth();
    expect(isShown()).toBeTrue();

    tick(CHECK_INTERVAL_MS);
    answerHealth();
    expect(isShown()).toBeFalse();
    backend.expectOne(`${API}/exams`).flush([]);

    tick(CHECK_INTERVAL_MS * 3);
    backend.expectNone(HEALTH);
  }));

  it('checks at once with the button', fakeAsync(() => {
    openHealthySite();
    showPage();

    fixture.nativeElement.querySelector('button').click();
    answerHealth();

    expect(isShown()).toBeFalse();
    backend.expectOne(`${API}/exams`).flush([]);
  }));

  it('keeps the address and loads the page when the API is back', fakeAsync(() => {
    openHealthySite();
    showPage();
    tick(CHECK_INTERVAL_MS);
    answerHealth();
    backend.expectOne(`${API}/exams`).flush(['exam']);

    expect(router.url).toBe('/list');
    expect(next).toHaveBeenCalledOnceWith(['exam']);
    expect(error).not.toHaveBeenCalled();
  }));

  it('never sends a change twice: its error comes when the API is back', fakeAsync(() => {
    openHealthySite();
    save();
    failWith(`${API}/exams`, 503);
    failHealth();
    expect(isShown()).toBeTrue();
    expect(error).not.toHaveBeenCalled();

    tick(CHECK_INTERVAL_MS);
    answerHealth();

    expect(error).toHaveBeenCalledOnceWith(jasmine.objectContaining({status: 503}));
    backend.expectNone(`${API}/exams`);
  }));

  it('replays a POST marked as a read', fakeAsync(() => {
    openHealthySite();
    http.post(`${API}/student/get`, {}, {context: readRequest()}).subscribe({next, error});
    failWith(`${API}/student/get`, 0);
    failHealth();
    tick(CHECK_INTERVAL_MS);
    answerHealth();
    backend.expectOne(`${API}/student/get`).flush([]);

    expect(next).toHaveBeenCalledTimes(1);
  }));

  it('ignores failures of other servers', fakeAsync(() => {
    openHealthySite();
    http.get('https://files.test/a.png').subscribe({next, error});
    failWith('https://files.test/a.png', 0);

    expect(error).toHaveBeenCalledTimes(1);
  }));

  it('never checks nor opens during an exam', fakeAsync(() => {
    openHealthySite('/exam');
    save();
    failWith(`${API}/exams`, 0);

    expect(isShown()).toBeFalse();
    expect(error).toHaveBeenCalledTimes(1);
  }));

  it('stays closed when an exam starts during the check', fakeAsync(() => {
    openHealthySite();
    read();
    failWith(`${API}/exams`, 0);
    router.navigateByUrl('/exam');
    tick();
    failHealth();

    expect(isShown()).toBeFalse();
    expect(error).toHaveBeenCalledTimes(1);
  }));

  it('closes when an exam starts', fakeAsync(() => {
    openHealthySite();
    showPage();
    router.navigateByUrl('/exam');
    tick();

    expect(isShown()).toBeFalse();
    failWith(`${API}/exams`, 0);
    expect(error).toHaveBeenCalledTimes(1);
    tick(CHECK_INTERVAL_MS);
    backend.expectNone(HEALTH);
  }));
});
