import type { EnvironmentVariable } from './environment-variable.model';
import type { Healthcheck } from './healthcheck.model';
import type { PortMapping } from './port-mapping.model';
import type { RestartPolicy } from './docker-service.model';
import type { VolumeMapping } from './volume-mapping.model';

export type ServiceCategory = 'runtime' | 'framework' | 'database' | 'cache' | 'proxy';

export interface ServiceCatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly displayName: string;
  readonly description: string;
  readonly category: ServiceCategory;
  readonly defaultImage: string;
  readonly accentColor: string;
  readonly iconKey: string;
  readonly defaults: {
    readonly ports?: readonly Omit<PortMapping, 'id'>[];
    readonly environment?: readonly Omit<EnvironmentVariable, 'id'>[];
    readonly volumes?: readonly Omit<VolumeMapping, 'id'>[];
    readonly restart?: RestartPolicy;
    readonly command?: string;
    readonly healthcheck?: Healthcheck;
  };
  /** IDs of catalog entries this service typically depends on. */
  readonly suggestedDependencies?: readonly string[];
}
