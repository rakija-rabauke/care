import { Injectable } from '@angular/core';
import { ContentStore } from './content-store';

export interface CertificateInput {
  email: string;
  title: string;
  completedOn: string;
}

export interface Certificate extends CertificateInput {
  id: number;
  volunteer: string;
  organisation: string;
}

/** Trainings of volunteers that the logged-in organisation has confirmed */
@Injectable({ providedIn: 'root' })
export class Certificates extends ContentStore<CertificateInput, Certificate> {
  constructor() {
    super('/api/organisation/certificates');
  }
}
