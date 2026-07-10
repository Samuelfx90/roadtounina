import { Component, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { Auth } from '../../services/auth'; 

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './navbar.html'
})
export class Navbar {
  private authService = inject(Auth);
  private router = inject(Router);

  isLoggedIn = this.authService.getIsLoggedIn();
  user = this.authService.getUser();

  onLogout() {
    this.authService.logout();    
    this.router.navigate(['/dashboard']);
  }
}