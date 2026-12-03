import { TestBed } from '@angular/core/testing';

import { Asociado } from './asociado';

describe('Asociado', () => {
  let service: Asociado;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Asociado);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
