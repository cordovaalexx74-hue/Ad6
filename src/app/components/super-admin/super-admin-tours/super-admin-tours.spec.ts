import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuperAdminTours } from './super-admin-tours';

describe('SuperAdminTours', () => {
  let component: SuperAdminTours;
  let fixture: ComponentFixture<SuperAdminTours>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuperAdminTours],
    }).compileComponents();

    fixture = TestBed.createComponent(SuperAdminTours);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
