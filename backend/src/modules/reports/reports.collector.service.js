import { createSupabaseClient } from "../../config/supabase.js";

// GET /api/reports/collector-form/:area_id?date=...
export const getCollectorForm = async (supabase, areaId, date) => {
  // 1. If no date provided, find latest verification date for this area
  let targetDate = date;
  if (!targetDate) {
    const { data: verification, error: verError } = await supabase
      .from("area_verifications")
      .select("collection_date")
      .eq("area_id", areaId)
      .order("collection_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (verError) {
      const dbError = new Error("Unable to find latest verification");
      dbError.statusCode = 500;
      dbError.cause = verError;
      throw dbError;
    }

    if (!verification) {
      const notFound = new Error("No verification found for this area");
      notFound.statusCode = 404;
      throw notFound;
    }

    targetDate = verification.collection_date;
  }

  // 2. Query v_collector_form for this area + date
  const { data, error } = await supabase
    .from("v_collector_form")
    .select("area_number, area_name, collector_name, list_no, account_no, borrower_name, current_balance, due_date, status")
    .eq("area_id", areaId)
    .eq("collection_date", targetDate)
    .order("list_no", { ascending: true });

  if (error) {
    const dbError = new Error("Unable to load collector form");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  // 3. Get area info (name, collector)
  const { data: areaInfo, error: areaError } = await supabase
    .from("areas")
    .select("area_id, area_number, area_name, collector:collectors(collector_id, full_name)")
    .eq("area_id", areaId)
    .maybeSingle();

  if (areaError) {
    const dbError = new Error("Unable to load area info");
    dbError.statusCode = 500;
    dbError.cause = areaError;
    throw dbError;
  }

  // 4. Map rows with blank for vacant slots
  const rows = (data ?? []).map((row) => ({
    list_no: row.list_no,
    account_no: row.account_no,
    borrower_name: row.borrower_name ?? "",
    current_balance: row.current_balance,
    due_date: row.due_date,
    status: row.status,
  }));

  // 4. Return structured response (formatted for printing)
  return {
    area_id: areaInfo?.area_id ?? areaId,
    area_number: areaInfo?.area_number ?? null,
    area_name: areaInfo?.area_name ?? null,
    collector_name: areaInfo?.collector?.full_name ?? "Vacant",
    date: targetDate,
    rows,
  };
};