import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuperAdminSolicitudes } from './super-admin-solicitudes';

describe('SuperAdminSolicitudes', () => {
  let component: SuperAdminSolicitudes;
  let fixture: ComponentFixture<SuperAdminSolicitudes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuperAdminSolicitudes],
    }).compileComponents();

    fixture = TestBed.createComponent(SuperAdminSolicitudes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
