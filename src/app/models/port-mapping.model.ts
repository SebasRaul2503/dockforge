export type PortProtocol = 'tcp' | 'udp';

export interface PortMapping {
  readonly id: string;
  hostPort: number;
  containerPort: number;
  protocol: PortProtocol;
}
