import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SERVICE_CATALOG } from '@core/catalog/service-catalog';
import type { DockerService, RestartPolicy } from '@models/docker-service.model';
import { RESTART_POLICIES } from '@models/docker-service.model';
import type { EnvironmentVariable } from '@models/environment-variable.model';
import type { PortMapping, PortProtocol } from '@models/port-mapping.model';
import type { VolumeMapping, VolumeMode } from '@models/volume-mapping.model';

import { ComposeStateService } from '@services/compose-state.service';
import { ServiceIconComponent } from '@shared/components/service-icon/service-icon.component';
import { createId } from '@utils/id.util';
import {
  findDuplicateEnvironmentKeys,
  findDuplicateHostPorts,
  isUniqueServiceName,
  validateEnvironmentVariable,
  validatePortMapping,
  validateServiceName,
  validateVolumeMapping,
} from '@validators/index';

interface ServiceErrors {
  readonly name?: string;
  readonly ports: ReadonlyMap<string, string>;
  readonly environment: ReadonlyMap<string, string>;
  readonly volumes: ReadonlyMap<string, string>;
  readonly duplicatePorts: readonly number[];
  readonly duplicateEnvKeys: readonly string[];
}

@Component({
  selector: 'app-service-config-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ServiceIconComponent],
  templateUrl: './service-config-card.component.html',
})
export class ServiceConfigCardComponent {
  private readonly state = inject(ComposeStateService);

  readonly service = input.required<DockerService>();

  readonly expanded = signal(true);

  readonly catalogEntry = computed(() =>
    SERVICE_CATALOG.find((entry) => entry.id === this.service().catalogId),
  );
  readonly accentColor = computed(() => this.catalogEntry()?.accentColor ?? '#6366f1');
  readonly displayName = computed(() => this.catalogEntry()?.displayName ?? this.service().name);

  readonly otherServiceNames = computed(() =>
    this.state.serviceNames().filter((name) => name !== this.service().name),
  );

  readonly errors = computed<ServiceErrors>(() => {
    const svc = this.service();
    const portErrors = new Map<string, string>();
    for (const port of svc.ports) {
      const result = validatePortMapping(port);
      if (!result.valid && result.error) {
        portErrors.set(port.id, result.error);
      }
    }
    const envErrors = new Map<string, string>();
    for (const env of svc.environment) {
      const result = validateEnvironmentVariable(env);
      if (!result.valid && result.error) {
        envErrors.set(env.id, result.error);
      }
    }
    const volErrors = new Map<string, string>();
    for (const vol of svc.volumes) {
      const result = validateVolumeMapping(vol);
      if (!result.valid && result.error) {
        volErrors.set(vol.id, result.error);
      }
    }
    const nameResult = validateServiceName(svc.name);
    let nameError = nameResult.error;
    if (!nameError) {
      const unique = isUniqueServiceName(svc.name, this.state.serviceNames());
      nameError = unique.error;
    }
    return {
      name: nameError,
      ports: portErrors,
      environment: envErrors,
      volumes: volErrors,
      duplicatePorts: findDuplicateHostPorts(svc.ports),
      duplicateEnvKeys: findDuplicateEnvironmentKeys(svc.environment),
    };
  });

  readonly hasErrors = computed(() => {
    const e = this.errors();
    return (
      Boolean(e.name) ||
      e.ports.size > 0 ||
      e.environment.size > 0 ||
      e.volumes.size > 0 ||
      e.duplicatePorts.length > 0 ||
      e.duplicateEnvKeys.length > 0
    );
  });

  readonly restartPolicies = RESTART_POLICIES;

  protected toggleExpanded(): void {
    this.expanded.update((current) => !current);
  }

  protected remove(): void {
    this.state.removeService(this.service().id);
  }

  protected onNameChange(name: string): void {
    this.state.updateService(this.service().id, { name });
  }

  protected onImageChange(image: string): void {
    this.state.updateService(this.service().id, { image });
  }

  protected onRestartChange(value: string): void {
    if (this.isRestartPolicy(value)) {
      this.state.updateService(this.service().id, { restart: value });
    }
  }

  protected onCommandChange(command: string): void {
    const trimmed = command.trim();
    this.state.updateService(this.service().id, {
      command: trimmed.length > 0 ? trimmed : undefined,
    });
  }

  protected addPort(): void {
    const ports = [
      ...this.service().ports,
      { id: createId('port'), hostPort: 8080, containerPort: 8080, protocol: 'tcp' as PortProtocol },
    ];
    this.state.updateService(this.service().id, { ports });
  }

  protected updatePort(portId: string, patch: Partial<Omit<PortMapping, 'id'>>): void {
    const ports = this.service().ports.map((port) =>
      port.id === portId ? { ...port, ...patch } : port,
    );
    this.state.updateService(this.service().id, { ports });
  }

  protected updatePortNumber(portId: string, field: 'hostPort' | 'containerPort', raw: string): void {
    const parsed = Number.parseInt(raw, 10);
    const value = Number.isFinite(parsed) ? parsed : 0;
    this.updatePort(portId, { [field]: value } as Partial<Omit<PortMapping, 'id'>>);
  }

  protected updatePortProtocol(portId: string, raw: string): void {
    if (raw === 'tcp' || raw === 'udp') {
      this.updatePort(portId, { protocol: raw });
    }
  }

  protected removePort(portId: string): void {
    const ports = this.service().ports.filter((port) => port.id !== portId);
    this.state.updateService(this.service().id, { ports });
  }

  protected addEnv(): void {
    const environment = [
      ...this.service().environment,
      { id: createId('env'), key: '', value: '' },
    ];
    this.state.updateService(this.service().id, { environment });
  }

  protected updateEnv(envId: string, patch: Partial<Omit<EnvironmentVariable, 'id'>>): void {
    const environment = this.service().environment.map((env) =>
      env.id === envId ? { ...env, ...patch } : env,
    );
    this.state.updateService(this.service().id, { environment });
  }

  protected removeEnv(envId: string): void {
    const environment = this.service().environment.filter((env) => env.id !== envId);
    this.state.updateService(this.service().id, { environment });
  }

  protected addVolume(): void {
    const volumes = [
      ...this.service().volumes,
      {
        id: createId('vol'),
        hostPath: './data',
        containerPath: '/data',
        mode: 'rw' as VolumeMode,
      },
    ];
    this.state.updateService(this.service().id, { volumes });
  }

  protected updateVolume(volumeId: string, patch: Partial<Omit<VolumeMapping, 'id'>>): void {
    const volumes = this.service().volumes.map((vol) =>
      vol.id === volumeId ? { ...vol, ...patch } : vol,
    );
    this.state.updateService(this.service().id, { volumes });
  }

  protected updateVolumeMode(volumeId: string, raw: string): void {
    if (raw === 'rw' || raw === 'ro') {
      this.updateVolume(volumeId, { mode: raw });
    }
  }

  protected removeVolume(volumeId: string): void {
    const volumes = this.service().volumes.filter((vol) => vol.id !== volumeId);
    this.state.updateService(this.service().id, { volumes });
  }

  protected onDependsOnChange(name: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.toggleDependsOn(name, input.checked);
  }

  protected toggleDependsOn(name: string, checked: boolean): void {
    const current = this.service().dependsOn;
    const next = checked
      ? Array.from(new Set([...current, name]))
      : current.filter((dep) => dep !== name);
    this.state.updateService(this.service().id, { dependsOn: next });
  }

  protected isDependsOn(name: string): boolean {
    return this.service().dependsOn.includes(name);
  }

  private isRestartPolicy(value: string): value is RestartPolicy {
    return (RESTART_POLICIES as readonly string[]).includes(value);
  }
}
