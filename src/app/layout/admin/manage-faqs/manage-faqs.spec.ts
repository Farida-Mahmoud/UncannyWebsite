import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManageFaqs } from './manage-faqs';

describe('ManageFaqs', () => {
  let component: ManageFaqs;
  let fixture: ComponentFixture<ManageFaqs>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManageFaqs]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManageFaqs);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
