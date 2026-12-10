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

// POST /api/areas/:area_id/drafts — upsert draft
export const saveDraft = async (supabase, areaId, { borrower_id, amount, collection_date }, userId) => {
  // 1. Verify borrower belongs to this area (has slot in area)
  const { data: slot, error: slotError } = await supabase
    .from("slots")
    .select("slot_id")
    .eq("area_id", areaId)
    .eq("current_borrower_id", borrower_id)
    .maybeSingle();

  if (slotError) {
    const dbError = new Error("Unable to verify borrower slot");
    dbError.statusCode = 500;
    dbError.cause = slotError;
    throw dbError;
  }

  if (!slot) {
    const notFound = new Error("Borrower not found in this area");
    notFound.statusCode = 404;
    throw notFound;
  }

  // 2. Upsert draft (insert or update on conflict)
  const { data, error } = await supabase
    .from("daily_drafts")
    .upsert(
      {
        area_id: areaId,
        borrower_id,
        collection_date,
        amount,
        created_by: userId,
      },
      { onConflict: "borrower_id,collection_date" }
    )
    .select(
      `draft_id, area_id, borrower_id, collection_date, amount, created_by, created_at,
       borrower:borrowers!daily_drafts_borrower_id_fkey(full_name),
       area:areas!daily_drafts_area_id_fkey(area_number, area_name)`
    )
    .single();

  if (error) {
    if (error.code === "23505") {
      const conflict = new Error("Draft already exists for this borrower on this date");
      conflict.statusCode = 409;
      conflict.cause = error;
      throw conflict;
    }
    const dbError = new Error("Unable to save draft");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return toDraftView(data);
};