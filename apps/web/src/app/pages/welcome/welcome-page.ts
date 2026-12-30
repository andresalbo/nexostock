import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { HttpClient } from '@angular/common/http';

@Component({ selector: 'app-welcome-page', imports: [FormsModule, RouterLink, MatButtonModule, MatCardModule, MatInputModule], templateUrl: './welcome-page.html', styleUrl: './welcome-page.scss' })
export class WelcomePage {
  private http = inject(HttpClient);
  loggedIn = signal(!!localStorage.getItem('nexostock-token'));
  email = 'operator@nexostock.local'; password = 'Operator123!'; loginError = '';
  login() { this.loginError = ''; this.http.post<{ accessToken: string }>('/api/v1/auth/login', { email: this.email, password: this.password }).subscribe({ next: ({ accessToken }) => { localStorage.setItem('nexostock-token', accessToken); this.loggedIn.set(true); }, error: () => (this.loginError = 'Credenciales inválidas o API no disponible') }); }
  logout() { localStorage.removeItem('nexostock-token'); this.loggedIn.set(false); }
}
