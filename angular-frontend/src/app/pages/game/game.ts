import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router'; 
import { RestBackendService } from '../../services/rest-backend.service'; 
import { Subscription, interval } from 'rxjs';
import { DialogService } from '../../services/dialog.service';

@Component({
  selector: 'app-game',
  standalone: true,
  templateUrl: './game.html',
  styleUrl: './game.css'
})
export class Game implements OnInit, OnDestroy {
  sanitizer = inject(DomSanitizer);
  restService = inject(RestBackendService);
  router = inject(Router);
  private dialog = inject(DialogService);
  
  currentGameId: number | null = null; 
  private timerSub?: Subscription;
  elapsedSeconds: number = 0;
  gameStartTime: Date | null=null;

  safeWikiHtml = signal<SafeHtml>('');
  clicks = signal<number>(0);
  targetPage = signal<string>('Caricamento...');
  formattedTime = signal<string>('00:00');
  currentPageTitle = signal<string>('Caricamento...');
  
  // NUOVO SIGNAL: Gestisce lo stato di blocco UI per evitare click multipli
  isLoading = signal<boolean>(false); 

  ngOnInit() { this.inizializzaPartita(); }
  ngOnDestroy() { this.stopTimer(); }

  inizializzaPartita() {
    this.isLoading.set(true); // Blocco iniziale
    this.restService.getCurrentGame().subscribe({
      next: (game) => {
        if (game && game.status === 'IN_PROGRESS') {
          this.riprendiPartita(game);
        } else {
          this.avviaNuovaPartita();
        }
      },
      error: (err) => {
        this.avviaNuovaPartita();
      }
    });
  }

  avviaNuovaPartita() {
    this.restService.startGame().subscribe({
      next: (response) => {
        this.currentGameId = response.gameId;
        this.clicks.set(0);
        this.gameStartTime= new Date(response.startTime || Date.now());
        this.elapsedSeconds = 0;
        this.targetPage.set(response.targetPage || 'Obiettivo sconosciuto'); 
        this.currentPageTitle.set(response.startPage || 'Pagina Iniziale');
        this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml(response.html || '<p>Errore: HTML non disponibile</p>'));
        this.startTimer();
        this.isLoading.set(false); // Sblocco UI
      },
      error: (err) => {
        console.error("Impossibile avviare la partita", err);
        this.isLoading.set(false); // Sblocco UI anche in caso di errore
      }
    });
  }

  riprendiPartita(game: any) {
    this.currentGameId = game.id;
    this.clicks.set(game.clicks);
    this.gameStartTime = new Date(game.startTime || Date.now());
    this.targetPage.set(game.targetPage || 'Obiettivo sconosciuto');
    this.currentPageTitle.set(game.currentPage || game.startPage || 'Pagina in corso');
  
    if (game.html) {
      this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml(game.html));
    } else {
      this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml('<p>Errore: HTML non disponibile</p>'));
    }
    this.startTimer();
    this.isLoading.set(false); // Sblocco UI
  }

  loadPageData(rawHtml: string) {
    this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml(rawHtml));
  }

  onWikiLinkClick(event: MouseEvent) {
    // 1. SE STA CARICANDO, BLOCCO OGNI AZIONE (Previene la pagina bianca e i click multipli)
    if (this.isLoading()) {
      event.preventDefault();
      return;
    }

    const target = event.target as HTMLElement;
    const anchor = target.closest('a.wiki-game-link');
    
    if(!anchor) return; 
    
    event.preventDefault(); // Previene il comportamento default (pagina bianca)
    
    const targetTitle = anchor.getAttribute('data-wiki-link');
    if(!targetTitle) return;

    this.makeMove(targetTitle);
  }
  
  makeMove(targetTitle: string) {
      if (!this.currentGameId || this.isLoading()) return;
      
      this.isLoading.set(true); // APPLICO IL BLOCCO UI: L'overlay compare

      this.restService.makeMove(this.currentGameId, targetTitle).subscribe({
          next: (response) => {
              if (response.status === 'WON') {
                  this.stopTimer();
                  this.dialog.showAlert(`Vittoria!`,`Tempo: ${this.formattedTime()}  Passaggi: ${response.clicks}`,'success');
                  this.router.navigate(['/dashboard']);
              } else {
                  this.clicks.set(response.clicks);
                  this.currentPageTitle.set(response.currentPage || targetTitle);
                  this.loadPageData(response.html || '<p>Errore: HTML non disponibile</p>');
                  window.scrollTo(0, 0); 
              }
              this.isLoading.set(false); // TOLGO IL BLOCCO UI
          },
          error: (err) => {
              this.dialog.showAlert('Errore!', err.error?.message || "Errore durante la mossa!",'error');
              console.error("Errore mossa:", err);
              this.isLoading.set(false); // TOLGO IL BLOCCO UI ANCHE SE FALLISCE
          }
      });
  }

  abbandonaPartita() {
    if (!this.currentGameId) return;
    this.isLoading.set(true);
    this.restService.abandonGame(this.currentGameId).subscribe({
      next: () => {
        this.stopTimer();
        this.isLoading.set(false);
        this.dialog.showAlert('Partita Abbandonata', 'Hai deciso di arrenderti. Ritorno alla dashboard...');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.dialog.showAlert('Errore!', err.error?.message || "Errore durante l'abbandono della partita.",'error');
      }
    });
  }

  startTimer() { /* INVARIATO DA TUO CODICE */
    this.stopTimer();
    this.updateTimeDisplay(); 
    this.timerSub = interval(1000).subscribe(() => { this.updateTimeDisplay(); });
  }

  updateTimeDisplay() { /* INVARIATO DA TUO CODICE */
    if (!this.gameStartTime) return;
    const now = new Date();
    this.elapsedSeconds = Math.floor((now.getTime() - this.gameStartTime.getTime()) / 1000);
    const hours = Math.floor(this.elapsedSeconds / 3600);
    const minutes = Math.floor((this.elapsedSeconds % 3600) / 60).toString().padStart(2, '0');
    const seconds = (this.elapsedSeconds % 60).toString().padStart(2, '0');
    if (hours > 0) {
      this.formattedTime.set(`${hours.toString().padStart(2, '0')}:${minutes}:${seconds}`);
    } else {
      this.formattedTime.set(`${minutes}:${seconds}`);
    }
  }

  stopTimer() { /* INVARIATO DA TUO CODICE */
    if (this.timerSub) { this.timerSub.unsubscribe(); this.timerSub = undefined; }
  }
}