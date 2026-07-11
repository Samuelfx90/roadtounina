import { Component, inject, OnInit, signal } from '@angular/core';
import { RestBackendService } from '../../services/rest-backend.service';
import { Auth } from '../../services/auth'

@Component({
  selector: 'app-stats-widget',
  standalone: true,
  templateUrl: './stats-widget.html'
})
export class StatsWidget implements OnInit {
  private restService = inject(RestBackendService);
  private authService= inject(Auth);
  isLoggedIn = this.authService.getIsLoggedIn();
  user = this.authService.getUser(); 
  stats = signal<any>({ gamesWon: 0, minClicks: 0, bestTime: 0 });

  ngOnInit() {
    this.restService.getMyStats().subscribe({
      next: (data) => this.stats.set(data),
      error: (err) => console.error("Errore statistiche personali", err)
    });
  }

  // Utility per trasformare i secondi (es. 102) in formato "01:42"
  formatTime(seconds: number): string {
    if (!seconds) return '00:00';
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }
}