import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getAreas,
  createArea,
  assignCollector,
} from "../../../src/modules/areas/areas.service.js";

/**
 * Fake Supabase client — records what the service did and
 * returns a canned result, so we can test WITHOUT a database.
 */
const makeClient = (result, log = {}) => {
  const builder = {
    select(cols) {
      log.cols = cols;
      return builder;
    },
    order(col, opts) {
      log.order = col;
      log.ascending = opts?.ascending;
      return builder;
    },
    insert(payload) {
      log.payload = payload;
      return builder;
    },
    single() {
      log.single = true;
      return builder;
    },
    update(payload) {
      log.update = payload;
      return builder;
    },
    eq(col, val) {
      log.eq = [col, val];
      return builder;
    },
    maybeSingle() {
      log.maybeSingle = true;
      return builder;
    },
    // makes the builder awaitable: await builder → result
    then(onFulfilled, onRejected) {
      return Promise.resolve(result).then(onFulfilled, onRejected);
    },
  };
  return {
    from(table) {
      log.table = table;
      return builder;
    },
  };
};

// ---------------- getAreas ----------------

test("getAreas: returns rows and queries areas ordered by area_number ASC", async () => {
  const log = {};
  const rows = await getAreas(
    makeClient({ data: [{ area_id: 1, area_number: 1 }], error: null }, log),
  );

  assert.deepEqual(rows, [{ area_id: 1, area_number: 1 }]);
  assert.equal(log.table, "areas");
  assert.equal(log.order, "area_number");
  assert.equal(log.ascending, true);
});

test("getAreas: throws 500 with cause when db fails", async () => {
  const client = makeClient({
    data: null,
    error: { message: "permission denied" },
  });

  await assert.rejects(
    () => getAreas(client),
    (err) => {
      assert.equal(err.message, "Unable to load areas");
      assert.equal(err.statusCode, 500);
      assert.equal(err.cause.message, "permission denied");
      return true;
    },
  );
});

// ---------------- createArea ----------------

test("createArea: inserts the resolved area_number into 'areas'", async () => {
  const log = {};
  const area = await createArea(
    makeClient({ data: { area_id: 9, area_number: 7 }, error: null }, log),
    { area_number: 7 },
  );

  assert.equal(log.table, "areas");
  assert.deepEqual(log.payload, { area_number: 7 }); // no collector_id key
  assert.equal(area.area_id, 9);
});

test("createArea: adds collector_id ONLY when provided", async () => {
  const log = {};
  await createArea(makeClient({ data: { area_id: 10 }, error: null }, log), {
    area_number: 3,
    collector_id: "uuid-abc",
  });

  assert.deepEqual(log.payload, { area_number: 3, collector_id: "uuid-abc" });
});

test("createArea: maps duplicate key (23505) to 409", async () => {
  const client = makeClient({
    data: null,
    error: { message: "duplicate key value", code: "23505" },
  });

  await assert.rejects(
    () => createArea(client, { area_number: 1 }),
    (err) => {
      assert.equal(err.statusCode, 409);
      assert.equal(err.message, "Area number or collector is already in use");
      assert.equal(err.cause.code, "23505");
      return true;
    },
  );
});

test("createArea: throws 500 with cause when insert fails", async () => {
  const client = makeClient({
    data: null,
    error: { message: "something broke", code: "XX000" },
  });

  await assert.rejects(
    () => createArea(client, { area_number: 1 }),
    (err) => {
      assert.equal(err.statusCode, 500);
      assert.equal(err.cause.code, "XX000");
      return true;
    },
  );
});

// ---------------- assignCollector ----------------

test("assignCollector: updates collector_id for the area", async () => {
  const log = {};
  const area = await assignCollector(
    makeClient({ data: { area_id: "a1", collector_id: "c1" }, error: null }, log),
    "a1",
    "c1",
  );

  assert.equal(log.table, "areas");
  assert.deepEqual(log.update, { collector_id: "c1" });
  assert.deepEqual(log.eq, ["area_id", "a1"]);
  assert.equal(area.collector_id, "c1");
});

test("assignCollector: accepts null to unassign", async () => {
  const log = {};
  await assignCollector(
    makeClient({ data: { area_id: "a1", collector_id: null }, error: null }, log),
    "a1",
    null,
  );

  assert.deepEqual(log.update, { collector_id: null });
});

test("assignCollector: maps duplicate collector (23505) to 409", async () => {
  const client = makeClient({
    data: null,
    error: { message: "duplicate key value", code: "23505" },
  });

  await assert.rejects(
    () => assignCollector(client, "a1", "c1"),
    (err) => {
      assert.equal(err.statusCode, 409);
      assert.equal(err.message, "Collector is already assigned to another area");
      assert.equal(err.cause.code, "23505");
      return true;
    },
  );
});

test("assignCollector: returns 404 when the area does not exist", async () => {
  const client = makeClient({ data: null, error: null });

  await assert.rejects(
    () => assignCollector(client, "missing", "c1"),
    (err) => {
      assert.equal(err.statusCode, 404);
      assert.equal(err.message, "Area not found");
      return true;
    },
  );
});
