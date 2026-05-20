import type { ComposeStack } from '@models/compose-stack.model';
import type { DockerService } from '@models/docker-service.model';
import type { EnvironmentVariable } from '@models/environment-variable.model';
import type { Healthcheck } from '@models/healthcheck.model';
import type { PortMapping } from '@models/port-mapping.model';
import type { VolumeMapping } from '@models/volume-mapping.model';

const INDENT = '  ';

interface YamlBuilder {
  readonly lines: string[];
  push(line: string): void;
}

function createBuilder(): YamlBuilder {
  const lines: string[] = [];
  return {
    lines,
    push(line: string): void {
      lines.push(line);
    },
  };
}

const RESERVED_SCALARS = new Set([
  'true',
  'false',
  'yes',
  'no',
  'on',
  'off',
  'null',
  '~',
  '',
]);

/** Quote a scalar value if needed to preserve YAML semantics. */
export function formatYamlScalar(value: string | number | boolean): string {
  if (typeof value === 'number') {
    if (Number.isFinite(value)) {
      return String(value);
    }
    return '"NaN"';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  const str = value;
  if (str === '') {
    return '""';
  }
  const lower = str.toLowerCase();
  if (RESERVED_SCALARS.has(lower)) {
    return `"${str}"`;
  }
  if (/^-?\d+(\.\d+)?$/.test(str)) {
    return `"${str}"`;
  }
  if (/[:#&*!,?{}[\]|>\n"']/.test(str) || /^\s|\s$/.test(str)) {
    const escaped = str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return `"${escaped}"`;
  }
  if (/^[@`]/.test(str)) {
    return `"${str}"`;
  }
  return str;
}

function indent(depth: number): string {
  return INDENT.repeat(depth);
}

function emitPort(port: PortMapping): string {
  const base = `${port.hostPort}:${port.containerPort}`;
  if (port.protocol === 'udp') {
    return `"${base}/udp"`;
  }
  return `"${base}"`;
}

function emitVolume(volume: VolumeMapping): string {
  const value = `${volume.hostPath}:${volume.containerPath}:${volume.mode}`;
  return formatYamlScalar(value);
}

function emitEnvironmentMap(builder: YamlBuilder, depth: number, env: EnvironmentVariable[]): void {
  const valid = env.filter((entry) => entry.key.trim().length > 0);
  if (valid.length === 0) {
    return;
  }
  builder.push(`${indent(depth)}environment:`);
  for (const entry of valid) {
    builder.push(`${indent(depth + 1)}${entry.key}: ${formatYamlScalar(entry.value)}`);
  }
}

function emitHealthcheck(builder: YamlBuilder, depth: number, hc: Healthcheck): void {
  builder.push(`${indent(depth)}healthcheck:`);
  builder.push(`${indent(depth + 1)}test: ${formatHealthcheckTest(hc.test)}`);
  if (hc.interval) {
    builder.push(`${indent(depth + 1)}interval: ${formatYamlScalar(hc.interval)}`);
  }
  if (hc.timeout) {
    builder.push(`${indent(depth + 1)}timeout: ${formatYamlScalar(hc.timeout)}`);
  }
  if (typeof hc.retries === 'number' && Number.isFinite(hc.retries)) {
    builder.push(`${indent(depth + 1)}retries: ${hc.retries}`);
  }
  if (hc.startPeriod) {
    builder.push(`${indent(depth + 1)}start_period: ${formatYamlScalar(hc.startPeriod)}`);
  }
}

function formatHealthcheckTest(test: string): string {
  const trimmed = test.trim();
  if (trimmed.startsWith('CMD-SHELL ')) {
    return `["CMD-SHELL", ${quote(trimmed.slice('CMD-SHELL '.length))}]`;
  }
  if (trimmed.startsWith('CMD ')) {
    const parts = trimmed.slice('CMD '.length).split(/\s+/).filter(Boolean);
    return `["CMD", ${parts.map(quote).join(', ')}]`;
  }
  if (trimmed === 'NONE') {
    return '["NONE"]';
  }
  return `["CMD-SHELL", ${quote(trimmed)}]`;
}

function quote(value: string): string {
  const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

function emitService(builder: YamlBuilder, service: DockerService): void {
  const depth = 2;
  builder.push(`${INDENT}${service.name}:`);
  builder.push(`${indent(depth)}image: ${formatYamlScalar(service.image)}`);

  if (service.command && service.command.trim().length > 0) {
    builder.push(`${indent(depth)}command: ${formatYamlScalar(service.command.trim())}`);
  }

  if (service.restart && service.restart !== 'no') {
    builder.push(`${indent(depth)}restart: ${formatYamlScalar(service.restart)}`);
  } else if (service.restart === 'no') {
    builder.push(`${indent(depth)}restart: "no"`);
  }

  if (service.ports.length > 0) {
    builder.push(`${indent(depth)}ports:`);
    for (const port of service.ports) {
      builder.push(`${indent(depth + 1)}- ${emitPort(port)}`);
    }
  }

  emitEnvironmentMap(builder, depth, service.environment);

  if (service.volumes.length > 0) {
    builder.push(`${indent(depth)}volumes:`);
    for (const volume of service.volumes) {
      builder.push(`${indent(depth + 1)}- ${emitVolume(volume)}`);
    }
  }

  if (service.dependsOn.length > 0) {
    builder.push(`${indent(depth)}depends_on:`);
    for (const dep of service.dependsOn) {
      builder.push(`${indent(depth + 1)}- ${formatYamlScalar(dep)}`);
    }
  }

  if (service.healthcheck) {
    emitHealthcheck(builder, depth, service.healthcheck);
  }
}

function collectNamedVolumes(stack: ComposeStack): readonly string[] {
  const names = new Set<string>();
  for (const service of stack.services) {
    for (const volume of service.volumes) {
      if (isNamedVolume(volume.hostPath)) {
        names.add(volume.hostPath);
      }
    }
  }
  return Array.from(names);
}

function isNamedVolume(hostPath: string): boolean {
  const trimmed = hostPath.trim();
  if (trimmed.length === 0) {
    return false;
  }
  if (trimmed.startsWith('./') || trimmed.startsWith('../') || trimmed.startsWith('/')) {
    return false;
  }
  if (trimmed.includes('/') || trimmed.includes('\\')) {
    return false;
  }
  return true;
}

/** Generate a deterministic docker-compose YAML document for a stack. */
export function generateComposeYaml(stack: ComposeStack): string {
  const builder = createBuilder();
  builder.push(`version: ${formatYamlScalar(stack.version)}`);

  if (stack.services.length > 0) {
    builder.push('');
    builder.push('services:');
    for (let i = 0; i < stack.services.length; i += 1) {
      if (i > 0) {
        builder.push('');
      }
      emitService(builder, stack.services[i]!);
    }
  }

  const namedVolumes = collectNamedVolumes(stack);
  if (namedVolumes.length > 0) {
    builder.push('');
    builder.push('volumes:');
    for (const volume of namedVolumes) {
      builder.push(`${INDENT}${volume}:`);
    }
  }

  return `${builder.lines.join('\n')}\n`;
}
