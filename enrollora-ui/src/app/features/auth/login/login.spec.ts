
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';

import { Login } from './login';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginResponse } from '../../../core/auth/auth.models';

describe('Login Component', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  const credentials = {
    email: 'student@example.com',
    password: 'Test@123'
  };

  function createResponse(role: string): LoginResponse {
    return {
      token: 'mock-token',
      role: role
    } as LoginResponse;
  }

  function getButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[type="submit"]');
  }

  async function updateView(): Promise<void> {
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function enterCredentials(
    email: string,
    password: string
  ): Promise<void> {
    const emailInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="email"]');

    const passwordInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[name="password"]');

    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));

    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input'));

    await updateView();
  }

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['login']
    );

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);

    spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(console, 'error');

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;

    await updateView();
  });

  // TC01 - Component creation
  it('should create the login component', () => {
    expect(component).toBeTruthy();
  });

  // TC02 - Initial credentials
  it('should initialize empty credentials', () => {
    expect(component.loginRequest.email).toBe('');
    expect(component.loginRequest.password).toBe('');
  });

  // TC03 - Initial loading state
  it('should initialize loading as false', () => {
    expect(component.isLoading).toBeFalse();
  });

  // TC04 - Initial error message
  it('should initialize empty error message', () => {
    expect(component.errorMessage).toBe('');
  });

  // TC05 - Empty form validation
  it('should disable login button for empty form', () => {
    expect(getButton().disabled).toBeTrue();
  });

  // TC06 - Invalid email validation
  it('should disable login button for invalid email', async () => {
    await enterCredentials('invalid-email', 'Test@123');

    expect(getButton().disabled).toBeTrue();
  });

  // TC07 - Empty password validation
  it('should disable login button for empty password', async () => {
    await enterCredentials('student@example.com', '');

    expect(getButton().disabled).toBeTrue();
  });

  // TC08 - Valid form validation
  it('should enable login button for valid credentials', async () => {
    await enterCredentials(
      credentials.email,
      credentials.password
    );

    expect(getButton().disabled).toBeFalse();
  });

  // TC09 - Login service call
  it('should call AuthService with correct credentials', () => {
    authService.login.and.returnValue(
      of(createResponse('Student'))
    );

    component.loginRequest = { ...credentials };
    component.onLogin();

    expect(authService.login)
      .toHaveBeenCalledOnceWith(credentials);
  });

  // TC10 - Loading state
  it('should maintain loading state during login', () => {
    const response$ = new Subject<LoginResponse>();

    authService.login.and.returnValue(response$);

    component.onLogin();

    expect(component.isLoading).toBeTrue();

    response$.next(createResponse('Student'));
    response$.complete();

    expect(component.isLoading).toBeFalse();
  });

  // TC11 - Admin login
  it('should navigate to admin dashboard', () => {
    authService.login.and.returnValue(
      of(createResponse('Administrator'))
    );

    component.onLogin();

    expect(router.navigate).toHaveBeenCalledWith([
      '/admin/dashboard'
    ]);

    expect(component.isLoading).toBeFalse();
  });

  // TC12 - Student login
  it('should navigate to student dashboard', () => {
    authService.login.and.returnValue(
      of(createResponse('Student'))
    );

    component.onLogin();

    expect(router.navigate).toHaveBeenCalledWith([
      '/student/dashboard'
    ]);

    expect(component.isLoading).toBeFalse();
  });

  // TC13 - Unknown role
  it('should not navigate for unknown role', () => {
    authService.login.and.returnValue(
      of(createResponse('Unknown'))
    );

    component.onLogin();

    expect(router.navigate).not.toHaveBeenCalled();
    expect(component.isLoading).toBeFalse();
  });

  // TC14 - Invalid credentials
  it('should display API detail error', () => {
    authService.login.and.returnValue(
      throwError(() => ({
        error: {
          detail: 'Invalid email or password'
        }
      }))
    );

    component.onLogin();

    expect(component.errorMessage)
      .toBe('Invalid email or password');

    expect(component.isLoading).toBeFalse();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  // TC15 - API message error
  it('should display API message error', () => {
    authService.login.and.returnValue(
      throwError(() => ({
        error: {
          message: 'Account is pending approval'
        }
      }))
    );

    component.onLogin();

    expect(component.errorMessage)
      .toBe('Account is pending approval');

    expect(component.isLoading).toBeFalse();
  });

  // TC16 - Default error message
  it('should display default error message', () => {
    authService.login.and.returnValue(
      throwError(() => ({}))
    );

    component.onLogin();

    expect(component.errorMessage).toBe(
      'Something went wrong. Please try again.'
    );

    expect(component.isLoading).toBeFalse();
  });

  // TC17 - Clear previous error
  it('should clear previous error on new login', () => {
    const response$ = new Subject<LoginResponse>();

    authService.login.and.returnValue(response$);

    component.errorMessage = 'Previous login failed';

    component.onLogin();

    expect(component.errorMessage).toBe('');

    response$.next(createResponse('Student'));
    response$.complete();
  });

// TC18 - Disable button during loading
it('should disable login button during loading', async () => {
  await enterCredentials(
    credentials.email,
    credentials.password
  );

  const response$ = new Subject<LoginResponse>();

  authService.login.and.returnValue(response$);

  const form: HTMLFormElement =
    fixture.nativeElement.querySelector('form');

  form.dispatchEvent(
    new Event('submit', {
      bubbles: true,
      cancelable: true
    })
  );

  await fixture.whenStable();
  fixture.detectChanges();

  expect(component.isLoading).toBeTrue();
  expect(getButton().disabled).toBeTrue();
  expect(getButton().textContent)
    .toContain('Logging in...');

  response$.next(createResponse('Student'));
  response$.complete();
});

// TC19 - Display error in UI
it('should display error message in UI', async () => {
  await enterCredentials(
    credentials.email,
    credentials.password
  );

  authService.login.and.returnValue(
    throwError(() => ({
      error: {
        detail: 'Invalid credentials'
      }
    }))
  );

  const form: HTMLFormElement =
    fixture.nativeElement.querySelector('form');

  form.dispatchEvent(
    new Event('submit', {
      bubbles: true,
      cancelable: true
    })
  );

  await fixture.whenStable();
  fixture.detectChanges();

  expect(component.errorMessage)
    .toBe('Invalid credentials');

  const alert =
    fixture.nativeElement.querySelector('.alert-danger');

  expect(alert).not.toBeNull();
  expect(alert?.textContent)
    .toContain('Invalid credentials');
});

  // TC20 - Forgot password link
  it('should display correct forgot password link', () => {
    const link: HTMLAnchorElement =
      fixture.nativeElement.querySelector(
        'a[routerLink="/forgot-password"]'
      );

    expect(link).not.toBeNull();
    expect(link?.getAttribute('href'))
      .toBe('/forgot-password');
  });
});
