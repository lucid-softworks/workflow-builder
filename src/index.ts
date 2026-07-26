import { type WorkflowExecutionContext } from "@lucid-softworks/workflow-core";
import { executeTask, type WorkflowTask } from "@lucid-softworks/workflow-task";

export type WorkflowInputResolver<TInput> = (
  workflowInput: unknown,
  results: ReadonlyMap<string, unknown>,
) => TInput;

export type WorkflowNode = Readonly<{
  id: string;
  dependencies: readonly string[];
  resolveInput: WorkflowInputResolver<unknown>;
  execute: (
    input: unknown,
    context: WorkflowExecutionContext,
  ) => Promise<unknown>;
}>;

export type WorkflowDefinition = Readonly<{
  id: string;
  nodes: readonly WorkflowNode[];
}>;

export type WorkflowNodeOptions<TInput> = Readonly<{
  dependencies?: readonly string[];
  input?: WorkflowInputResolver<TInput>;
}>;

function defaultInput(taskId: string): WorkflowInputResolver<unknown> {
  return (workflowInput) => {
    if (
      workflowInput !== null &&
      typeof workflowInput === "object" &&
      Object.hasOwn(workflowInput, taskId)
    )
      return (workflowInput as Record<string, unknown>)[taskId];
    return workflowInput;
  };
}

export function workflowNode<TInput, TOutput>(
  task: WorkflowTask<TInput, TOutput>,
  options: WorkflowNodeOptions<TInput> = {},
): WorkflowNode {
  return {
    dependencies: [...(options.dependencies ?? [])],
    execute: (input, context) => executeTask(task, input, context),
    id: task.id,
    resolveInput: options.input ?? defaultInput(task.id),
  };
}

export function defineWorkflow(
  id: string,
  nodes: readonly WorkflowNode[],
): WorkflowDefinition {
  if (id.length === 0) throw new TypeError("Workflow id cannot be empty");
  return { id, nodes: [...nodes] };
}
