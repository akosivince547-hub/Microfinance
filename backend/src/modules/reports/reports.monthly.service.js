import { createSupabaseClient } from "../../config/supabase.js";

// GET /api/reports/monthly?year=...&month=...&area_id=...
export const getMonthlyReport = async (supabase, areaId, year, month) => {
  // 1. Default year/month to current
  const now = new Date();
  const targetYear = year || now.getFullYear();
  const targetMonth = month || now.getMonth() + 1; // getMonth() is 0-indexed

  // 2. Build query on area_verifications for the month
  let query = supabase
    .from("area_verifications")
    .select(
      `verification_id, area_id, collection_date, system_total, area:areas(area_number, area_name)`
    )
    .gte("collection_date", `${targetYear}-${String(targetMonth).padStart(2, "0")}-01`)
    .lt("collection_date", `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-01`)
    .order("area_number", { ascending: true });

  if (areaId) {
    query = query.eq("area_id", areaId);
  }

  const { data, error } = await query;

  if (error) {
    const dbError = new Error("Unable to load monthly report");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  // 3. Aggregate by area
  const areaMap = new Map();
  for (const v of data ?? []) {
    const key = v.area_id;
    if (!areaMap.has(key)) {
      areaMap.set(key, {
        area_id: v.area_id,
        area_number: v.area?.area_number ?? null,
        area_name: v.area?.area_name ?? null,
        total_collections: 0,
        verification_count: 0,
      });
    }
    const area = areaMap.get(key);
    area.total_collections += Number(v.system_total || 0);
    area.verification_count += 1;
  }

  // 4. Calculate DCA (Daily Collection Average) per area
  const areas = Array.from(areaMap.values()).map((a) => {
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    const dca = a.verification_count > 0
      ? Math.round(a.total_collections / a.verification_count)
      : 0;
    return {
      ...a,
      dca,
    };
  });

  // 5. Calculate system total
  const systemTotal = areas.reduce((sum, a) => sum + a.total_collections, 0);

  return {
    year: targetYear,
    month: targetMonth,
    areas,
    system_total: systemTotal,
    total_areas: areas.length,
  };
};