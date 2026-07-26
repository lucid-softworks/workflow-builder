import { numberSchema, stringSchema } from "@lucid-softworks/schema-primitives";
import { defineTask } from "@lucid-softworks/workflow-task";
import { describe, expect, it } from "vitest";

import { defineWorkflow, workflowNode } from "../src/index.js";

const task = defineTask({
  id: "length",
  input: stringSchema(),
  output: numberSchema(),
  run: (value) => value.length,
});

describe("workflow builder", () => {
  it("creates typed nodes with default keyed input resolution", async () => {
    const node = workflowNode(task, { dependencies: ["start"] });
    expect(node.dependencies).toEqual(["start"]);
    expect(node.resolveInput({ length: "abc" }, new Map())).toBe("abc");
    expect(node.resolveInput("direct", new Map())).toBe("direct");
    await expect(
      node.execute("abc", {
        attempt: 1,
        executionId: "run",
        results: new Map(),
        signal: new AbortController().signal,
        taskId: "length",
      }),
    ).resolves.toBe(3);
  });

  it("supports result-aware typed input resolvers", () => {
    const node = workflowNode(task, {
      input: (_input, results) => String(results.get("previous")),
    });
    expect(node.resolveInput(null, new Map([["previous", 42]]))).toBe("42");
  });

  it("defines workflows and rejects empty ids", () => {
    const node = workflowNode(task);
    expect(defineWorkflow("example", [node])).toEqual({
      id: "example",
      nodes: [node],
    });
    expect(() => defineWorkflow("", [])).toThrow("Workflow id cannot be empty");
  });
});
