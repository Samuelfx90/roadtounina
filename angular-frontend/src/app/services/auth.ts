import { HttpClient } from '@angular/common/http';
import { Injectable,inject,signal } from '@angular/core';
import { tap } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class Auth {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api/auth'; 
  private isLoggedIn = signal<boolean>(!!localStorage.getItem('token'));
  private user = signal<string | null>(localStorage.getItem('username'));

  login(credentials: { username: string; password: string }) {
    return this.http.post<{message: string, token: string, username: string}>(`${this.apiUrl}/login`, credentials)
    .pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
        localStorage.setItem('username', response.username);
        this.isLoggedIn.set(true);
        this.user.set(response.username);
      })
    );
  }

  register(credentials: { username: string; password: string }) {
    return this.http.post<{message: string, userId: number}>(`${this.apiUrl}/register`, credentials);
  }
  
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    this.isLoggedIn.set(false);
    this.user.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getIsLoggedIn() {
    return this.isLoggedIn.asReadonly();
  }

  getUser() {
    return this.user.asReadonly();
  }
}