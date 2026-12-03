import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SuperAdminUsuarios } from './super-admin-usuarios';

describe('SuperAdminUsuarios', () => {
  let component: SuperAdminUsuarios;
  let fixture: ComponentFixture<SuperAdminUsuarios>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuperAdminUsuarios],
    }).compileComponents();

    fixture = TestBed.createComponent(SuperAdminUsuarios);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
