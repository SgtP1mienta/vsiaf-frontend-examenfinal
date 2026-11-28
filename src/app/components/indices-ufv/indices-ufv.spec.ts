import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IndicesUfv } from './indices-ufv';

describe('IndicesUfv', () => {
  let component: IndicesUfv;
  let fixture: ComponentFixture<IndicesUfv>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IndicesUfv],
    }).compileComponents();

    fixture = TestBed.createComponent(IndicesUfv);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
