import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetalleTour } from './detalle-tour';

describe('DetalleTour', () => {
  let component: DetalleTour;
  let fixture: ComponentFixture<DetalleTour>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleTour],
    }).compileComponents();

    fixture = TestBed.createComponent(DetalleTour);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
