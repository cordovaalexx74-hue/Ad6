import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AsociadoMisTours } from './asociado-mis-tours';

describe('AsociadoMisTours', () => {
  let component: AsociadoMisTours;
  let fixture: ComponentFixture<AsociadoMisTours>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AsociadoMisTours],
    }).compileComponents();

    fixture = TestBed.createComponent(AsociadoMisTours);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
