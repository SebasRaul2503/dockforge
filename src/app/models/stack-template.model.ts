import type { ComposeStack } from './compose-stack.model';

export interface StackTemplate {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly accentColor: string;
  readonly tags: readonly string[];
  readonly create: () => ComposeStack;
}
