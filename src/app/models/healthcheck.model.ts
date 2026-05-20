export interface Healthcheck {
  test: string;
  interval?: string;
  timeout?: string;
  retries?: number;
  startPeriod?: string;
}
