import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { TestimonialsService } from './testimonials';

describe('TestimonialsService', () => {
  let service: TestimonialsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(TestimonialsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
