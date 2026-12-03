import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PagoReserva } from './pago-reserva';

describe('PagoReserva', () => {
  let component: PagoReserva;
  let fixture: ComponentFixture<PagoReserva>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PagoReserva],
    }).compileComponents();

    fixture = TestBed.createComponent(PagoReserva);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
