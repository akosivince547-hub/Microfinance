import { createSupabaseClient } from "../../config/supabase.js";

// GET /api/reports/daily-summary?date=...&area_id=...
export const getDailySummary = async (supabase, areaId, date) => {
  // 1. Default date to today (YYYY-MM-DD)
  const targetDate = date || new Date().toISOString().split("T")[0];

  // 2. Build query on area_verifications
  let query = supabase
    .from("area_verifications")
    .select(
      `verification_id, area_id, collector_id, collection_date, system_total, counted_cash, verified_by, created_at, area:areas(area_number, area_name), collector:collectors(collector_id, full_name)`
    )
    .eq("collection_date", targetDate)
    .order("area_number", { ascending: true });

  // 3. Optional area filter
  if (areaId) {
    query = query.eq("area_id", areaId);
  }

  // 4. Execute
  const { data, error } = await query;

  if (error) {
    const dbError = new Error("Unable to load daily summary");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  // 5. Map to view format
  const areas = (data ?? []).map((v) => ({
    area_id: v.area_id,
    area_number: v.area?.area_number ?? null,
    area_name: v.area?.area_name ?? null,
    collector_id: v.collector_id,
    collector_name: v.collector?.full_name ?? "Vacant",
    collection_date: v.collection_date,
    system_total: v.system_total,
    counted_cash: v.counted_cash,
    verified_by: v.verified_by,
    verified_at: v.created_at,
  }));

  // 6. Calculate system total
  const systemTotal = areas.reduce((sum, a) => sum + Number(a.system_total || 0), 0);

  // 7. Return structured response
  return {
    date: targetDate,
    areas,
    system_total: systemTotal,
    total_areas: areas.length,
  };
};