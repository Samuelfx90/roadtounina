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
  currentPageTitle= signal<string>('Caricamento...');

  ngOnInit() { this.inizializzaPartita(); }
  ngOnDestroy() { this.stopTimer(); }

  inizializzaPartita() {
    this.restService.getCurrentGame().subscribe({
      next: (game) => {
        console.log("dentro next");
        if (game && game.status === 'IN_PROGRESS') {
          console.log("prima di riprendiPartita");
          this.riprendiPartita(game);
          console.log("dopo riprendiPartita");
        } else {
          console.log("prima di avviaNuovaPartita");
          this.avviaNuovaPartita();
          console.log("dopo avviaNuovaPartita");
        }
      },
      error: (err) => {
        console.log("Errore in getCurrentGame:", err);
        if (err.status === 404) {
           console.log("Nessuna partita in sospeso trovata, ne avvio una nuova.");
           this.avviaNuovaPartita();
        } else {
           console.error("ATTENZIONE: Errore imprevisto in getCurrentGame:", err);
           this.avviaNuovaPartita(); 
        }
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
      },
      error: (err) => {
        console.error("Impossibile avviare la partita", err);
      }
    });
  }

  riprendiPartita(game: any) {
    console.log("Riprendo partita esistente:", game);
    this.currentGameId = game.id;
    this.clicks.set(game.clicks);
    this.gameStartTime = new Date(game.startTime || Date.now());
    this.targetPage.set(game.targetPage || 'Obiettivo sconosciuto');
    this.currentPageTitle.set(game.currentPage || game.startPage || 'Pagina in corso');
  
    if (game.html) {
      this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml(game.html));
    } else {
      console.warn("ATTENZIONE: Il backend non ha inviato l'HTML della partita esistente!");
      this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml('<p>Errore: HTML non disponibile</p>'));
    }
    this.startTimer();
  }

  loadPageData(rawHtml: string) {
    this.safeWikiHtml.set(this.sanitizer.bypassSecurityTrustHtml(rawHtml));
  }

  onWikiLinkClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const anchor = target.closest('a.wiki-game-link');
    if(!anchor) return; 
    event.preventDefault();
    const targetTitle = anchor.getAttribute('data-wiki-link');
    if(!targetTitle) {
      console.warn("Link esterno o senza titolo ignorato:", anchor);
      return;
    }
    console.log("Mossa su:", targetTitle);
    this.makeMove(targetTitle);
  }
  
  makeMove(targetTitle: string) {
      if (!this.currentGameId) return;
      this.restService.makeMove(this.currentGameId, targetTitle).subscribe({
          next: (response) => {
              if (response.status === 'WON') {
                  this.stopTimer();
                  this.dialog.showAlert(`Vittoria!`,`Tempo: ${this.formattedTime()}  Passaggi: ${response.clicks}`);
                  this.router.navigate(['/dashboard']);
              } else {
                  this.clicks.set(response.clicks);
                  this.currentPageTitle.set(response.currentPage || targetTitle);
                  this.loadPageData(response.html || '<p>Errore: HTML non disponibile</p>');
                  window.scrollTo(0, 0); 
              }
          },
          error: (err) => {
              this.dialog.showAlert('Errore!', err.error?.message || "Errore durante la mossa!");
              console.error("Errore mossa:", err);
          }
      });
  }

  abbandonaPartita() {
    if (!this.currentGameId) return;
    console.log(this.currentGameId);
    const conferma = confirm("Sei sicuro di voler abbandonare la partita? Il percorso verrà interrotto definitivamente.");
    if (!conferma) return;
    this.restService.abandonGame(this.currentGameId).subscribe({
      next: () => {
        this.stopTimer();
        this.dialog.showAlert('Partita Abbandonata', 'Hai deciso di arrenderti. Ritorno alla dashboard...');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        console.log(err);
        this.dialog.showAlert('Errore!', err.error?.message || "Errore durante l'abbandono della partita.");
        console.error("Errore abbandono:", err);
      }
    });
  }

  startTimer() {
    this.stopTimer();
    this.updateTimeDisplay(); 
    this.timerSub = interval(1000).subscribe(() => {
      this.updateTimeDisplay();
    });
  }

  updateTimeDisplay() {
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

  stopTimer() {
    if (this.timerSub) {
      this.timerSub.unsubscribe();
      this.timerSub = undefined;
    }
  }
}