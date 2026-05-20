import { Injectable, computed, signal } from '@angular/core';

import type { ComposeStack } from '@models/compose-stack.model';
import type { DockerService } from '@models/docker-service.model';
import type { ServiceCatalogEntry } from '@models/service-catalog.model';

import { createServiceFromCatalog } from '@utils/service-factory';

const INITIAL_STACK: ComposeStack = {
  name: 'untitled-stack',
  version: '3.9',
  services: [],
};

@Injectable({ providedIn: 'root' })
export class ComposeStateService {
  private readonly stack = signal<ComposeStack>(INITIAL_STACK);

  readonly state = this.stack.asReadonly();
  readonly services = computed(() => this.stack().services);
  readonly serviceCount = computed(() => this.stack().services.length);
  readonly serviceNames = computed(() => this.stack().services.map((s) => s.name));
  readonly isEmpty = computed(() => this.stack().services.length === 0);

  /**
   * Add a service from a catalog entry. Returns true if added, false if a
   * service originating from the same catalog entry already exists for
   * entries that don't make sense to duplicate (single-instance services
   * like databases/proxies).
   */
  addServiceFromCatalog(entry: ServiceCatalogEntry): boolean {
    const stack = this.stack();
    if (this.isSingleInstanceCategory(entry) && this.hasCatalog(stack, entry.id)) {
      return false;
    }

    const name = this.makeUniqueName(entry.name, stack.services);
    const service = createServiceFromCatalog(entry, { name });
    this.stack.update((current) => ({
      ...current,
      services: [...current.services, service],
    }));
    return true;
  }

  removeService(serviceId: string): void {
    this.stack.update((current) => {
      const services = current.services
        .filter((service) => service.id !== serviceId)
        .map((service) => ({
          ...service,
          dependsOn: service.dependsOn.filter((dep) => {
            const target = current.services.find((s) => s.id === serviceId);
            return target ? dep !== target.name : true;
          }),
        }));
      return { ...current, services };
    });
  }

  updateService(serviceId: string, patch: Partial<Omit<DockerService, 'id'>>): void {
    this.stack.update((current) => ({
      ...current,
      services: current.services.map((service) =>
        service.id === serviceId ? { ...service, ...patch } : service,
      ),
    }));
  }

  replaceService(service: DockerService): void {
    this.stack.update((current) => ({
      ...current,
      services: current.services.map((s) => (s.id === service.id ? service : s)),
    }));
  }

  setStackName(name: string): void {
    this.stack.update((current) => ({ ...current, name }));
  }

  reset(): void {
    this.stack.set(INITIAL_STACK);
  }

  loadStack(stack: ComposeStack): void {
    this.stack.set(stack);
  }

  hasCatalogService(catalogId: string): boolean {
    return this.hasCatalog(this.stack(), catalogId);
  }

  private hasCatalog(stack: ComposeStack, catalogId: string): boolean {
    return stack.services.some((service) => service.catalogId === catalogId);
  }

  private isSingleInstanceCategory(entry: ServiceCatalogEntry): boolean {
    return (
      entry.category === 'database' || entry.category === 'cache' || entry.category === 'proxy'
    );
  }

  private makeUniqueName(base: string, services: readonly DockerService[]): string {
    const taken = new Set(services.map((s) => s.name));
    if (!taken.has(base)) {
      return base;
    }
    for (let suffix = 2; suffix < 1000; suffix += 1) {
      const candidate = `${base}-${suffix}`;
      if (!taken.has(candidate)) {
        return candidate;
      }
    }
    return `${base}-${Date.now().toString(36)}`;
  }
}
