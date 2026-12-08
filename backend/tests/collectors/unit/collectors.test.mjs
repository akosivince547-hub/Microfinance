import { test } from "node:test";
import assert from "node:assert/strict";

import { assignAreaSchema } from "../../../src/modules/collectors/collectors.validator.js";
import { setCollectorArea } from "../../../src/modules/collectors/collectors.service.js";

const AREA_ID = "684c09ae-d143-4d77-a7a5-dfacde824306";
const COLLECTOR_ID = "38bdabde-4446-49b1-bd34-b8d905ff187e";

// ---------------- validator ----------------

test("assignAreaSchema: accepts a valid area UUID", () => {
  const result = assignAreaSchema.safeParse({
    params: { collector_id: COLLECTOR_ID },
    body: { area_id: AREA_ID },
  });

  assert.equal(result.success, true);
  assert.equal(result.data.body.area_id, AREA_ID);
});

test("assignAreaSchema: accepts null area_id to unassign", () => {
  const result = assignAreaSchema.safeParse({
    params: { collector_id: COLLECTOR_ID },
    body: { area_id: null },
  });

  assert.equal(result.success, true);
  assert.equal(result.data.body.area_id, null);
});

test("assignAreaSchema: rejects a malformed area_id", () => {
  const result = assignAreaSchema.safeParse({
    params: { collector_id: COLLECTOR_ID },
    body: { area_id: "not-a-uuid" },
  });

  assert.equal(result.success, false);
  assert.ok(
    result.error.issues.some((issue) => issue.path.join(".") === "body.area_id"),
  );
});

// ---------------- service ----------------

const makeRpcClient = (result, log = {}) => ({
  rpc(fn, args) {
    log.fn = fn;
    log.args = args;
    return Promise.resolve(result);
  },
});

test("setCollectorArea: forwards a real area_id to the RPC", async () => {
  const log = {};
  const assignment = { area_id: AREA_ID, collector_id: COLLECTOR_ID };
  const result = await setCollectorArea(
    makeRpcClient({ data: assignment, error: null }, log),
    COLLECTOR_ID,
    AREA_ID,
  );

  assert.equal(log.fn, "set_collector_area");
  assert.deepEqual(log.args, {
    p_collector_id: COLLECTOR_ID,
    p_area_id: AREA_ID,
  });
  assert.equal(result, assignment);
});

test("setCollectorArea: forwards null area_id so the RPC can unassign", async () => {
  const log = {};
  const assignment = { area_id: null, collector_id: COLLECTOR_ID };
  const result = await setCollectorArea(
    makeRpcClient({ data: assignment, error: null }, log),
    COLLECTOR_ID,
    null,
  );

  assert.deepEqual(log.args, {
    p_collector_id: COLLECTOR_ID,
    p_area_id: null,
  });
  assert.equal(result, assignment);
});

test("setCollectorArea: maps P0002 to 404", async () => {
  await assert.rejects(
    () =>
      setCollectorArea(
        makeRpcClient({ data: null, error: { code: "P0002" } }),
        COLLECTOR_ID,
        AREA_ID,
      ),
    (err) => {
      assert.equal(err.statusCode, 404);
      return true;
    },
  );
});
