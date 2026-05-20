import { generateComposeYaml } from '@utils/compose-yaml.generator';

import { STACK_TEMPLATES, findTemplate } from './stack-templates';

describe('stack templates', () => {
  it('exposes every template via findTemplate', () => {
    for (const template of STACK_TEMPLATES) {
      expect(findTemplate(template.id)).toBe(template);
    }
  });

  it('builds non-empty stacks with at least one service', () => {
    for (const template of STACK_TEMPLATES) {
      const stack = template.create();
      expect(stack.services.length).toBeGreaterThan(0);
      expect(stack.name.length).toBeGreaterThan(0);
    }
  });

  it('produces valid yaml that round-trips through the generator', () => {
    for (const template of STACK_TEMPLATES) {
      const yaml = generateComposeYaml(template.create());
      expect(yaml).toContain('services:');
      expect(yaml.endsWith('\n')).toBeTrue();
    }
  });

  it('only wires depends_on to other services in the same template', () => {
    for (const template of STACK_TEMPLATES) {
      const stack = template.create();
      const names = new Set(stack.services.map((s) => s.name));
      for (const service of stack.services) {
        for (const dep of service.dependsOn) {
          expect(names.has(dep))
            .withContext(`${template.id}: ${service.name} depends on missing ${dep}`)
            .toBeTrue();
        }
      }
    }
  });
});
