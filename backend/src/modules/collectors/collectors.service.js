// LIST COLLECTORS (with status from v_collectors view)
export const getCollectors = async (supabase) => {
  const { data, error } = await supabase
    .from("v_collectors")
    .select("*")
    .order("full_name", { ascending: true });

  if (error) {
    const dbError = new Error("Unable to load collectors");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }
  return data;
};

// CREATE COLLECTOR
export const createCollector = async (supabase, { full_name }) => {
  const { data, error } = await supabase
    .from("collectors")
    .insert({ full_name })
    .select("collector_id, full_name, is_removed, created_at")
    .single();

  if (error) {
    const dbError = new Error("Unable to create collector");
    dbError.statusCode = 500;
    dbError.cause = error;

    if (error.code === "23505") {
      dbError.message = "Collector with this name already exists";
      dbError.statusCode = 409;
    }

    throw dbError;
  }
  return data;
};

// MARK COLLECTOR AS REMOVED (with auto-unassign from area)
export const removeCollector = async (supabase, collectorId) => {
  // 1. Check if collector is assigned to an area
  const { data: area, error: areaError } = await supabase
    .from("areas")
    .select("area_id")
    .eq("collector_id", collectorId)
    .maybeSingle();

  if (areaError) {
    const dbError = new Error("Unable to check collector assignment");
    dbError.statusCode = 500;
    dbError.cause = areaError;
    throw dbError;
  }

  // 2. If assigned, unassign the area (set collector_id = NULL)
  if (area) {
    const { error: unassignError } = await supabase
      .from("areas")
      .update({ collector_id: null })
      .eq("area_id", area.area_id);

    if (unassignError) {
      const dbError = new Error("Unable to unassign collector from area");
      dbError.statusCode = 500;
      dbError.cause = unassignError;
      throw dbError;
    }
  }

  // 3. Mark collector as removed
  const { data, error } = await supabase
    .from("collectors")
    .update({ is_removed: true })
    .eq("collector_id", collectorId)
    .select("collector_id, full_name, is_removed, created_at")
    .maybeSingle();

  if (error) {
    const dbError = new Error("Unable to remove collector");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  if (!data) {
    const notFoundError = new Error("Collector not found");
    notFoundError.statusCode = 404;
    throw notFoundError;
  }

  return data;
};
export const setCollectorArea = async (supabase, collector_id, area_id) => {
  const { data, error } = await supabase.rpc("set_collector_area", {
    p_collector_id: collector_id,
    p_area_id: area_id,
  });
  if (error) {
    const dbError = new Error(
      error.message || "Unable to update collector assignment",
    );
    if (error.code === "P0002")
      dbError.statusCode = 404; 
    else if (error.code === "42501")
      dbError.statusCode = 403; 
    else dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return data;
};
