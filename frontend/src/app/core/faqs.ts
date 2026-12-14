import { Injectable } from '@angular/core';
import { ContentStore, Edited } from './content-store';

export type FaqTopic = 'relatives' | 'safety' | 'volunteers';

export interface FaqInput {
  topic: FaqTopic;
  questionDe: string;
  answerDe: string;
  questionEn: string;
  answerEn: string;
}

export interface Faq extends FaqInput, Edited {}

/** Everybody reads the FAQs, organisations and admins edit them */
@Injectable({ providedIn: 'root' })
export class Faqs extends ContentStore<FaqInput, Faq> {
  constructor() {
    super('/api/faqs');
  }
}
