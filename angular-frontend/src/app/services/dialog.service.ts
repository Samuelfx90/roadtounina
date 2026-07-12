import { Injectable, signal } from '@angular/core';

export type DialogType = 'info' | 'success' | 'error' | 'warning';

export interface DialogState {
  isOpen: boolean;
  title: string;
  message: string;
  type: DialogType;
}

@Injectable({
  providedIn: 'root'
})

export class DialogService {
  private state = signal<DialogState>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info'
  });

  dialogState = this.state.asReadonly();

  showAlert(title: string, message: string, type: DialogType = 'info') {
    this.state.set({ isOpen: true, title, message, type });
  }

  close() {
    this.state.update(s => ({ ...s, isOpen: false }));
  }
}