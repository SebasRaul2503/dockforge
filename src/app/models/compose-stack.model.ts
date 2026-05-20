import type { DockerService } from './docker-service.model';

export interface ComposeStack {
  name: string;
  version: string;
  services: DockerService[];
}
