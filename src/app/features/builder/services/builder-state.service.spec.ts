import { TestBed } from '@angular/core/testing';

import { BuilderStateService } from './builder-state.service';

describe('BuilderStateService', () => {
  let service: BuilderStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BuilderStateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
