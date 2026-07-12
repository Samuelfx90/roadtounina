import { Component, inject } from '@angular/core';
import { DialogService } from '../../services/dialog.service';

@Component({
  selector: 'app-dialog',
  standalone: true,
  templateUrl:"./dialog.html",
  styleUrl:"./dialog.css" 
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