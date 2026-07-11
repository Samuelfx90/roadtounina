import { Component, inject, OnInit, signal } from '@angular/core';
import { RestBackendService } from '../../services/rest-backend.service';

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  templateUrl: './leaderboard.html',
  styleUrl: './leaderboard.css',
})
export class Leaderboard implements OnInit {
  private restService = inject(RestBackendService);
  
  players = signal<any[]>([]);
  isLoading = signal<boolean>(true);
  
  currentPage = signal<number>(1);
  totalPages = signal<number>(1);

  ngOnInit() {
    this.caricaClassifica(1);
  }

  caricaClassifica(page: number) {
    if (page < 1 || (this.totalPages() > 0 && page > this.totalPages())) return;
    
    this.isLoading.set(true);
    this.restService.getLeaderboard(page).subscribe({
      next: (res) => {
        this.players.set(res.data);
        this.currentPage.set(res.currentPage);
        this.totalPages.set(res.totalPages);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error("Errore nel caricamento della classifica", err);
        this.isLoading.set(false);
      }
    });
  }

  // Funzione helper per calcolare la posizione in base alla pagina
  getGlobalRank(index: number): number {
    return (this.currentPage() - 1) * 50 + index + 1;
  }
}