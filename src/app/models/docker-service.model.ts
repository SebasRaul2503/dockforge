import type { EnvironmentVariable } from './environment-variable.model';
import type { Healthcheck } from './healthcheck.model';
import type { PortMapping } from './port-mapping.model';
import type { VolumeMapping } from './volume-mapping.model';

export type RestartPolicy = 'no' | 'always' | 'on-failure' | 'unless-stopped';

export const RESTART_POLICIES: readonly RestartPolicy[] = [
  'no',
  'always',
  'on-failure',
  'unless-stopped',
] as const;

export interface DockerService {
  readonly id: string;
  name: string;
  image: string;
  catalogId?: string;
  ports: PortMapping[];
  environment: EnvironmentVariable[];
  volumes: VolumeMapping[];
  dependsOn: string[];
  restart: RestartPolicy;
  command?: string;
  healthcheck?: Healthcheck;
}
