import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { NearbyRequest } from '../../core/mock-data';

/**
 * OpenStreetMap with Leaflet.
 * The map only shows approximate areas
 */
@Component({
  selector: 'app-request-map',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #map class="map" role="region" [attr.aria-label]="'nearby.mapLabel' | t"></div>
    <p class="caption text-muted">{{ 'nearby.mapHint' | t }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .map {
      height: 32rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-l);
      z-index: 0;
    }
    :host ::ng-deep .map-number {
      display: grid;
      place-items: center;
      width: 2.25rem !important;
      height: 2.25rem !important;
      border: 3px solid #fff;
      border-radius: 50%;
      background: var(--color-primary-dark);
      color: #fff;
      font: 700 1rem var(--font-body);
    }
  `,
})
export class RequestMap implements OnDestroy {
  private readonly i18n = inject(I18n);
  readonly requests = input.required<NearbyRequest[]>();
  private readonly element = viewChild.required<ElementRef<HTMLElement>>('map');
  private map?: LeafletMap;
  private layer?: LayerGroup;
  private shown = '';
  private leaflet?: typeof import('leaflet');

  constructor() {
    afterNextRender(async () => {
      const module = await import('leaflet');
      const L = (this.leaflet = ((module as unknown as { default?: typeof import('leaflet') }).default ?? module));
      this.map = L.map(this.element().nativeElement, { scrollWheelZoom: false, keyboard: false }).setView(
        [48.311, 14.282],
        14,
      );
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap',
      }).addTo(this.map);
      this.layer = L.layerGroup().addTo(this.map);
      this.draw();
    });
    effect(() => {
      this.requests();
      this.i18n.lang();
      this.draw();
    });
  }

  private draw(): void {
    const L = this.leaflet;
    if (!L || !this.map || !this.layer) return;
    this.layer.clearLayers();
    this.requests().forEach((r, i) => {
      L.circle(r.area, { radius: 220, color: '#0b5f6b', weight: 2, dashArray: '6 4', fillOpacity: 0.12, interactive: false }).addTo(this.layer!);
      L.marker(r.area, {
        keyboard: false,
        interactive: false,
        icon: L.divIcon({ className: 'map-number', html: String(i + 1), iconSize: [36, 36] }),
      }).addTo(this.layer!);
    });
    const ids = this.requests().map((r) => r.id).sort((a, b) => a - b).join();
    if (ids && ids !== this.shown) {
      this.map.fitBounds(L.latLngBounds(this.requests().map((r) => r.area)), { padding: [48, 48], maxZoom: 14 });
    }
    this.shown = ids;
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}