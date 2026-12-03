import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AsociadoCrearTour } from './asociado-crear-tour';

describe('AsociadoCrearTour', () => {
  let component: AsociadoCrearTour;
  let fixture: ComponentFixture<AsociadoCrearTour>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsociadoCrearTour],
    }).compileComponents();

    fixture = TestBed.createComponent(AsociadoCrearTour);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
