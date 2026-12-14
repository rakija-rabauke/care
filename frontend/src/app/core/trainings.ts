import { Injectable } from '@angular/core';
import { ContentStore, Edited } from './content-store';

export interface TrainingInput {
  titleDe: string;
  textDe: string;
  titleEn: string;
  textEn: string;
}

export interface Training extends TrainingInput, Edited {}

/** Training material: volunteers read it, organisations and admins edit it */
@Injectable({ providedIn: 'root' })
export class Trainings extends ContentStore<TrainingInput, Training> {
  constructor() {
    super('/api/trainings');
  }
}
