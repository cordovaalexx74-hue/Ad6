import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AsociadoDashboard } from './asociado-dashboard';

describe('AsociadoDashboard', () => {
  let component: AsociadoDashboard;
  let fixture: ComponentFixture<AsociadoDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsociadoDashboard],
    }).compileComponents();

    fixture = TestBed.createComponent(AsociadoDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
