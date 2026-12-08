import { createSupabaseClient } from "../../config/supabase.js";

const borrowerSelect = `
  borrower_id,
  full_name,
  status,
  inactive_since,
  created_at
`;

const toBorrowerView = (borrower) => ({
  borrower_id: borrower.borrower_id,
  full_name: borrower.full_name,
  status: borrower.status,
  inactive_since: borrower.inactive_since,
  created_at: borrower.created_at,
});

// GET /api/areas/:area_id/borrowers
export const getBorrowers = async (supabase, areaId) => {
  const { data, error } = await supabase
    .from("slots")
    .select(
      //joins borrowers through current_borrower_id FK
      `current_borrower_id, borrower:borrowers!slots_current_borrower_id_fkey(${borrowerSelect})`,
    )
    .eq("area_id", areaId)
    .not("current_borrower_id", "is", null);

  if (error) {
    const dbError = new Error("Unable to load borrowers");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? [])
    .map((row) => row.borrower)
    .filter(Boolean)
    .map(toBorrowerView);
};

// POST /api/areas/:area_id/borrowers
export const addBorrower = async (supabase, { areaId, full_name, slot_id }) => {
  // 1. Unique name check (ilike = case-insensitive; trim matches DB index)
  const { error: dupError } = await supabase
    .from("borrowers")
    .select("borrower_id")
    .ilike("full_name", full_name.trim())
    .limit(1);

  if (dupError) {
    const dbError = new Error("Unable to check name uniqueness");
    dbError.statusCode = 500;
    dbError.cause = dupError;
    throw dbError;
  }

  // 2. Resolve target slot
  let targetSlotId = slot_id;

  if (!targetSlotId) {
    // Auto-assign: find lowest vacant slot in this area
    const { data: freeSlot, error: freeError } = await supabase
      .from("slots")
      .select("slot_id")
      .eq("area_id", areaId)
      .is("current_borrower_id", null)
      .order("position", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (freeError) {
      const dbError = new Error("Unable to find vacant slot");
      dbError.statusCode = 500;
      dbError.cause = freeError;
      throw dbError;
    }

    if (freeSlot) {
      targetSlotId = freeSlot.slot_id;
    }
  }

  // 3. No vacant slot → create new at next position
  if (!targetSlotId) {
    const { data: area, error: areaError } = await supabase
      .from("areas")
      .select("area_number")
      .eq("area_id", areaId)
      .maybeSingle();

    if (areaError) {
      const dbError = new Error("Unable to check area");
      dbError.statusCode = 500;
      dbError.cause = areaError;
      throw dbError;
    }

    if (!area) {
      const notFound = new Error("Area not found");
      notFound.statusCode = 404;
      throw notFound;
    }

    const { data: maxSlot, error: maxError } = await supabase
      .from("slots")
      .select("position")
      .eq("area_id", areaId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (maxError) {
      const dbError = new Error("Unable to determine next position");
      dbError.statusCode = 500;
      dbError.cause = maxError;
      throw dbError;
    }

    const nextPosition = (maxSlot?.position ?? 0) + 1;

    const { data: newSlot, error: slotError } = await supabase
      .from("slots")
      .insert({ area_id: areaId, position: nextPosition })
      .select("slot_id")
      .single();

    if (slotError) {
      const dbError = new Error("Unable to create slot");
      dbError.statusCode = 500;
      dbError.cause = slotError;
      throw dbError;
    }

    targetSlotId = newSlot.slot_id;
  }

  // 4. Insert borrower
  const { data: borrower, error: borrowerError } = await supabase
    .from("borrowers")
    .insert({ full_name: full_name.trim() })
    .select(borrowerSelect)
    .single();

  if (borrowerError) {
    if (borrowerError.code === "23505") {
      const conflict = new Error("Borrower with this name already exists");
      conflict.statusCode = 409;
      conflict.cause = borrowerError;
      throw conflict;
    }
    const dbError = new Error("Unable to add borrower");
    dbError.statusCode = 500;
    dbError.cause = borrowerError;
    throw dbError;
  }

  // 5. Assign slot to borrower
  const { error: assignError } = await supabase
    .from("slots")
    .update({ current_borrower_id: borrower.borrower_id })
    .eq("slot_id", targetSlotId);

  if (assignError) {
    const dbError = new Error("Unable to assign slot to borrower");
    dbError.statusCode = 500;
    dbError.cause = assignError;
    throw dbError;
  }

  return toBorrowerView(borrower);
};

// PATCH /api/borrowers/:borrower_id/inactive
export const setBorrowerInactive = async (supabase, borrowerId) => {
  // 1. Find borrower's slot
  const { data: slot, error: slotError } = await supabase
    .from("slots")
    .select("slot_id")
    .eq("current_borrower_id", borrowerId)
    .maybeSingle();

  if (slotError) {
    const dbError = new Error("Unable to find borrower's slot");
    dbError.statusCode = 500;
    dbError.cause = slotError;
    throw dbError;
  }

  // 2. Release the slot
  if (slot) {
    const { error: unassignError } = await supabase
      .from("slots")
      .update({ current_borrower_id: null })
      .eq("slot_id", slot.slot_id);

    if (unassignError) {
      const dbError = new Error("Unable to release slot");
      dbError.statusCode = 500;
      dbError.cause = unassignError;
      throw dbError;
    }
  }

  // 3. Mark borrower inactive
  const { data, error } = await supabase
    .from("borrowers")
    .update({
      status: "inactive",
      inactive_since: new Date().toISOString().split("T")[0],
    })
    .eq("borrower_id", borrowerId)
    .select(borrowerSelect)
    .maybeSingle();

  if (error) {
    const dbError = new Error("Unable to set borrower inactive");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  if (!data) {
    const notFound = new Error("Borrower not found");
    notFound.statusCode = 404;
    throw notFound;
  }

  return toBorrowerView(data);
};

//Check if another borrower already has this name
export const editBorrowerName = async (supabase, borrower_id, full_name) => {
  const { data: existing, error: duplicateError } = await supabase
    .from("borrowers")
    .select("borrower_id")
    .ilike("full_name", full_name.trim())
    .limit(1);

  if (duplicateError) {
    const dbError = new Error("Unable to check name uniqueness");
    dbError.statusCode = 500;
    dbError.cause = dupError;
    throw dbError;
  }
  if (
    existing &&
    existing.length > 0 &&
    existing[0].borrower_id !== borrowerId
  ) {
    const conflict = new Error("Borrower with this name already exists");
    conflict.statusCode = 409;
    throw conflict;
  }

  //Update Nmae
  const { data, error } = await supabase
    .from("borrowers")
    .update({ full_name: full_name.trim() })
    .eq("borrower_id", borrower_id)
    .select(borrowerSelect)
    .maybeSingle();

  if (error) {
    const dbError = new Error("Unable to update borrower name");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }
  if (!data) {
    const notFound = new Error("Borrower not found");
    notFound.statusCode = 404;
    throw notFound;
  }
  return toBorrowerView(data);
};
