import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeaderboardWidget } from './leaderboard-widget';

describe('LeaderboardWidget', () => {
  let component: LeaderboardWidget;
  let fixture: ComponentFixture<LeaderboardWidget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeaderboardWidget],
    }).compileComponents();

    fixture = TestBed.createComponent(LeaderboardWidget);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
