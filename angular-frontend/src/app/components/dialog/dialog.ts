import { Component, inject } from '@angular/core';
import { DialogService } from '../../services/dialog.service';

@Component({
  selector: 'app-dialog',
  standalone: true,
  template: `
    @if (dialogService.dialogState().isOpen) {
      <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
        
        <div class="bg-white border-4 border-black shadow-[8px_8px_0_0_rgba(0,0,0,1)] max-w-md w-full p-6 text-center animate-pop">
          
          <h2 class="text-2xl font-bold mb-4 uppercase" [class]="getColorClass()">
            {{ dialogService.dialogState().title }}
          </h2>
          
          <p class="text-lg mb-8 text-black font-mono">
            {{ dialogService.dialogState().message }}
          </p>
          
          <button 
            (click)="close()"
            class="bg-yellow-400 hover:bg-yellow-300 border-4 border-black px-6 py-2 uppercase font-bold shadow-[4px_4px_0_0_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all">
            OK
          </button>
        </div>

      </div>
    }
  `,
  styles: [`
    .animate-pop {
      animation: pop 0.2s ease-out forwards;
    }
    @keyframes pop {
      0% { transform: scale(0.9); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
  `]
})
export class DialogComponent {
  dialogService = inject(DialogService);

  close() {
    this.dialogService.close();
  }

  getColorClass(): string {
    const type = this.dialogService.dialogState().type;
    switch (type) {
      case 'error': return 'text-red-600';
      case 'success': return 'text-green-600';
      case 'warning': return 'text-orange-500';
      default: return 'text-blue-600';
    }
  }
}