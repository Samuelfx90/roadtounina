import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameLauncher } from './game-launcher';

describe('GameLauncher', () => {
  let component: GameLauncher;
  let fixture: ComponentFixture<GameLauncher>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameLauncher],
    }).compileComponents();

    fixture = TestBed.createComponent(GameLauncher);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
