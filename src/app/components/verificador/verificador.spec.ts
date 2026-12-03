import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Verificador } from './verificador';

describe('Verificador', () => {
  let component: Verificador;
  let fixture: ComponentFixture<Verificador>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Verificador],
    }).compileComponents();

    fixture = TestBed.createComponent(Verificador);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
