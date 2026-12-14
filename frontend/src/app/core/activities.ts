import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ContentStore } from './content-store';

export interface ActivityInput {
  title: string;
  description: string;
  location: string;
  contact: string;
  date: string;
  start: string;
  end: string;
}

export interface Activity extends ActivityInput {
  id: number;
  organisation: string;
}

@Injectable({ providedIn: 'root' })
export class OwnActivities extends ContentStore<ActivityInput, Activity> {
  constructor() {
    super('/api/organisation/activities');
  }
}

@Injectable({ providedIn: 'root' })
export class Activities extends ContentStore<ActivityInput, Activity> {
  constructor() {
    super('/api/activities');
  }

  override async remove(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`/api/admin/activities/${id}`));
    this.forget(id);
  }
}
