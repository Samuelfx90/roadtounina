import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive], 
  templateUrl: './navbar.html'
})
export class Navbar {
  authService = inject(Auth); 
  private router = inject(Router);
  isLoggedIn = this.authService.getIsLoggedIn();
  user = this.authService.getUser(); 
  isMenuOpen: boolean = false;

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  closeMenu(): void {
    this.isMenuOpen = false;
  }

  onLogout() {
    this.authService.logout();    
    this.router.navigate(['/dashboard']);
    this.closeMenu();
  }
}