const AREA_SELECT = `
  area_id,
  area_number,
  area_name,
  collector_id,
  created_at,
  collector:collectors(collector_id, full_name)
`;
// GET AREA
export const getAreas = async (supabase) => {
  const { data, error } = await supabase
    .from("areas")
    .select(AREA_SELECT)
    .order("area_number", { ascending: true });

  if (error) {
    const dbError = new Error("Unable to load areas");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }
  return data;
};
const getNextAreaNumber = async (supabase) => {
  const { data, error } = await supabase
    .from("areas")
    .select("area_number")
    .order("area_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    const dbError = new Error("Unable to determine the next area number");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data?.area_number ?? 0) + 1;
};

// CREATE AREA
export const createArea = async (supabase, { area_number, collector_id }) => {
  const resolvedAreaNumber =
    area_number === undefined || area_number === null
      ? await getNextAreaNumber(supabase)
      : area_number;

  const payload = { area_number: resolvedAreaNumber };
  if (collector_id !== undefined) payload.collector_id = collector_id;

  const { data, error } = await supabase
    .from("areas")
    .insert(payload)
    .select(AREA_SELECT)
    .single();

  if (error) {
    const dbError = new Error("Unable to create area");
    dbError.statusCode = 500;
    dbError.cause = error;

    if (error.code === "23505") {
      dbError.message = "Area number or collector is already in use";
      dbError.statusCode = 409;
    }

    throw dbError;
  }
  return data;
};

// ASSIGN / REASSIGN / UNASSIGN COLLECTOR
export const assignCollector = async (supabase, areaId, collectorId) => {
  const { data, error } = await supabase
    .from("areas")
    .update({ collector_id: collectorId })
    .eq("area_id", areaId)
    .select(AREA_SELECT)
    .maybeSingle();

  if (error) {
    const dbError = new Error("Unable to assign collector");
    dbError.statusCode = 500;
    dbError.cause = error;

    // Map known Postgres SQLSTATE error codes to HTTP statuses
    if (error.code === "23505") {
      // Unique constraint violation — collector already assigned to another area
      dbError.message = "Collector is already assigned to another area";
      dbError.statusCode = 409;
    } else if (error.code === "23503") {
      // Foreign-key violation — referenced area_id or collector_id does not exist
      dbError.message = "Referenced area or collector does not exist";
      dbError.statusCode = 404;
    } else if (error.code === "42703") {
      // Column does not exist — typically a broken trigger referencing a missing column
      dbError.message = "Database schema error: trigger references missing column. Contact admin to fix the trigger.";
      dbError.statusCode = 500;
    } else if (error.code === "23505") {
      // Duplicate (redundant, kept for clarity if logic changes)
      dbError.message = "Collector is already assigned to another area";
      dbError.statusCode = 409;
    } else {
      // Any other unexpected DB error — generic message, don't leak cause details
      dbError.message = "Failed to assign collector. Please try again later.";
      dbError.statusCode = 500;
    }

    throw dbError;
  }

  if (!data) {
    const notFoundError = new Error("Area not found");
    notFoundError.statusCode = 404;
    throw notFoundError;
  }

  return data;
};