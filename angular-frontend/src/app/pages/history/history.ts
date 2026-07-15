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
  currentPage = signal<number>(1);
  totalPages = signal<number>(1);
  selectedGame = signal<any>(null);

  ngOnInit() {
    this.loadPage(1);
  }

  loadPage(page: number) {
    if (page < 1 || (this.totalPages() > 0 && page > this.totalPages())) return;
    
    this.isLoading.set(true);
    this.restService.getHistory(page).subscribe({
      next: (res) => {
        this.games.set(res.data);
        this.currentPage.set(res.currentPage);
        this.totalPages.set(res.totalPages);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error("Errore nel recupero dello storico:", err);
        this.isLoading.set(false);
      }
    });
  }

  openDetails(game: any) {
    document.body.style.overflow = 'hidden'; 
    this.selectedGame.set(game);
  }

  closeDetails() {
    document.body.style.overflow = 'auto'; 
    this.selectedGame.set(null);
  }

  formatTime(seconds: number): string {
    if (!seconds) return '00:00';
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600)/60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
}