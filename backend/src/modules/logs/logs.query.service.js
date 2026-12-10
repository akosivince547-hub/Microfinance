import { createSupabaseClient } from "../../config/supabase.js";

const logSelect = `
  log_id,
  created_at,
  action,
  performed_by,
  area_id,
  account_no,
  borrower_id,
  previous_borrower_id,
  collector_id,
  previous_collector_id,
  details,
  performed_by_user:profiles!activity_logs_performed_by_fkey(user_id, full_name, role),
  area:areas!activity_logs_area_id_fkey(area_number, area_name),
  borrower:borrowers!activity_logs_borrower_id_fkey(full_name),
  previous_borrower:borrowers!activity_logs_previous_borrower_id_fkey(full_name),
  collector:collectors!activity_logs_collector_id_fkey(collector_id, full_name),
  previous_collector:collectors!activity_logs_previous_collector_id_fkey(collector_id, full_name)
`;

const toLogView = (log) => ({
  log_id: log.log_id,
  created_at: log.created_at,
  action: log.action,
  performed_by: log.performed_by,
  performed_by_user: log.performed_by_user
    ? {
        user_id: log.performed_by_user.user_id,
        full_name: log.performed_by_user.full_name,
        role: log.performed_by_user.role,
      }
    : null,
  area_id: log.area_id,
  area_number: log.area?.area_number ?? null,
  area_name: log.area?.area_name ?? null,
  account_no: log.account_no,
  borrower_id: log.borrower_id,
  borrower_name: log.borrower?.full_name ?? null,
  previous_borrower_id: log.previous_borrower_id,
  previous_borrower_name: log.previous_borrower?.full_name ?? null,
  collector_id: log.collector_id,
  collector_name: log.collector?.full_name ?? null,
  previous_collector_id: log.previous_collector_id,
  previous_collector_name: log.previous_collector?.full_name ?? null,
  details: log.details,
});

// GET /api/logs
export const getLogs = async (supabase, filters = {}) => {
  let query = supabase
    .from("activity_logs")
    .select(logSelect)
    .order("created_at", { ascending: false });

  if (filters.action) {
    query = query.eq("action", filters.action);
  }
  if (filters.date_from) {
    query = query.gte("created_at", filters.date_from);
  }
  if (filters.date_to) {
    query = query.lte("created_at", filters.date_to + "T23:59:59");
  }
  if (filters.area_id) {
    query = query.eq("area_id", filters.area_id);
  }
  if (filters.borrower_id) {
    query = query.eq("borrower_id", filters.borrower_id);
  }
  if (filters.collector_id) {
    query = query.eq("collector_id", filters.collector_id);
  }
  if (filters.performed_by) {
    query = query.eq("performed_by", filters.performed_by);
  }
  if (filters.limit) {
    query = query.limit(filters.limit);
  }
  if (filters.offset) {
    query = query.range(filters.offset, filters.offset + (filters.limit || 100) - 1);
  }

  const { data, error } = await query;

  if (error) {
    const dbError = new Error("Unable to load logs");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? []).map(toLogView);
};

// GET /api/logs/:log_id
export const getLogById = async (supabase, logId) => {
  const { data, error } = await supabase
    .from("activity_logs")
    .select(logSelect)
    .eq("log_id", logId)
    .maybeSingle();

  if (error) {
    const dbError = new Error("Unable to load log");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  if (!data) {
    const notFound = new Error("Log not found");
    notFound.statusCode = 404;
    throw notFound;
  }

  return toLogView(data);
};