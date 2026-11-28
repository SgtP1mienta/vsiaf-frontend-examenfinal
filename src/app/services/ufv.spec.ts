import { TestBed } from '@angular/core/testing';
import { Ufv } from './ufv';

describe('Ufv', () => {
  let service: Ufv;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Ufv);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
