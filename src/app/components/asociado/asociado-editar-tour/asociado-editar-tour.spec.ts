import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AsociadoEditarTour } from './asociado-editar-tour';

describe('AsociadoEditarTour', () => {
  let component: AsociadoEditarTour;
  let fixture: ComponentFixture<AsociadoEditarTour>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsociadoEditarTour],
    }).compileComponents();

    fixture = TestBed.createComponent(AsociadoEditarTour);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
