import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ImportarJsonModalComponent } from './importar-json-modal.component';

describe('ImportarJsonModalComponent', () => {
  let component: ImportarJsonModalComponent;
  let fixture: ComponentFixture<ImportarJsonModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImportarJsonModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ImportarJsonModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
