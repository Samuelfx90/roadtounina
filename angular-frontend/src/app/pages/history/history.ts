import { Component, inject, OnInit, signal } from '@angular/core';
import { RestBackendService } from '../../services/rest-backend.service';

@Component({
  selector: 'app-history',
  standalone: true,
  templateUrl: './history.html'
})
export class History implements OnInit {
  private restService = inject(RestBackendService);
  
  games = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  ngOnInit() {
    this.restService.getHistory().subscribe({
      next: (data) => {
        this.games.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error("Errore nel recupero dello storico:", err);
        this.isLoading.set(false);
      }
    });
  }

  formatTime(seconds: number): string {
    if (!seconds) return '00:00';
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }
}