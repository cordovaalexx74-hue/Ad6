import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AsociadoReportes } from './asociado-reportes';

describe('AsociadoReportes', () => {
  let component: AsociadoReportes;
  let fixture: ComponentFixture<AsociadoReportes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsociadoReportes],
    }).compileComponents();

    fixture = TestBed.createComponent(AsociadoReportes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
