import { createSupabaseClient } from "../../config/supabase.js";

const draftSelect = `
  draft_id,
  area_id,
  borrower_id,
  collection_date,
  amount,
  created_by,
  created_at,
  borrower:borrowers!daily_drafts_borrower_id_fkey(full_name),
  area:areas!daily_drafts_area_id_fkey(area_number, area_name)
`;

const toDraftView = (draft) => ({
  draft_id: draft.draft_id,
  area_id: draft.area_id,
  borrower_id: draft.borrower_id,
  borrower_name: draft.borrower?.full_name ?? null,
  area_number: draft.area?.area_number ?? null,
  area_name: draft.area?.area_name ?? null,
  collection_date: draft.collection_date,
  amount: draft.amount,
  created_by: draft.created_by,
  created_at: draft.created_at,
});

// GET /api/areas/:area_id/drafts?date=...
export const getDrafts = async (supabase, areaId, date) => {
  const { data, error } = await supabase
    .from("daily_drafts")
    .select(draftSelect)
    .eq("area_id", areaId)
    .eq("collection_date", date)
    .order("created_at", { ascending: true });

  if (error) {
    const dbError = new Error("Unable to load drafts");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? []).map(toDraftView);
};

// Helper: get area total for a date (used by verify)
export const getAreaDraftTotal = async (supabase, areaId, date) => {
  const { data, error } = await supabase
    .from("daily_drafts")
    .select("amount")
    .eq("area_id", areaId)
    .eq("collection_date", date);

  if (error) {
    const dbError = new Error("Unable to calculate draft total");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? []).reduce((sum, d) => sum + Number(d.amount), 0);
};