type CompensateFn = () => Promise<void> | void;

interface CompletedStep {
  name: string;
  compensate: CompensateFn;
}

/**
 * Minimal saga orchestrator: run steps forward; on failure, compensate
 * completed steps in reverse order (no distributed broker — in-process only).
 * shortcut: single-process only, upgrade to outbox/worker when jobs leave this Node process.
 */
export class Saga {
  private readonly completed: CompletedStep[] = [];

  async step(name: string, action: () => Promise<void>, compensate: CompensateFn = async () => {}): Promise<void> {
    await action();
    this.completed.push({ name, compensate });
  }

  async run(definition: (saga: Saga) => Promise<void>): Promise<void> {
    try {
      await definition(this);
    } catch (err) {
      for (const step of [...this.completed].reverse()) {
        try {
          await step.compensate();
        } catch (compensateErr) {
          console.error(`Saga compensate failed for step ${step.name}:`, compensateErr);
        }
      }
      throw err;
    }
  }
}
