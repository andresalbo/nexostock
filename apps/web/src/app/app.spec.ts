import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    }).compileComponents();
  });

  for (const path of ['/main', '/old']) {
    it('shows both modes after signing in from ' + path, async () => {
      localStorage.removeItem('nexostock-token');
      const harness = await RouterTestingHarness.create(path);
      expect(TestBed.inject(Router).url).toBe('/welcome');
      const page = harness.routeNativeElement!;
      page.querySelector('button')!.click();
      TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/login').flush({ accessToken: 'demo' });
      try {
        harness.detectChanges();
        expect(page.querySelector('a[href="/main"]')).toBeTruthy();
        expect(page.querySelector('a[href="/old"]')).toBeTruthy();
      } finally {
        localStorage.removeItem('nexostock-token');
      }
    });
  }

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the router outlet', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('should expose main and old as named routes', () => {
    expect(routes.map((route) => route.path)).toContain('main');
    expect(routes.map((route) => route.path)).toContain('old');
  });
});
