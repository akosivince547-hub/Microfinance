const SLOT_FIELDS =
  "slot_id, position, account_no, current_borrower_id, borrower:borrowers!slots_current_borrower_id_fkey(full_name)";

const toSlotView = (slot) => {
  const borrower = Array.isArray(slot.borrower)
    ? slot.borrower[0]
    : slot.borrower;

  return {
    slot_id: slot.slot_id,
    position: slot.position,
    account_no: slot.account_no,
    status: slot.current_borrower_id ? "Occupied" : "Vacant",
    borrower_name: borrower?.full_name ?? null,
  };
};

const loadSlots = async (supabase, area_id, onlyVacant = false) => {
  let query = supabase
    .from("slots")
    .select(SLOT_FIELDS)
    .eq("area_id", area_id)
    .order("position", { ascending: true });

  if (onlyVacant) query = query.is("current_borrower_id", null);

  const { data, error } = await query;

  if (error) {
    const dbError = new Error("Unable to load Slots");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? []).map(toSlotView);
};

export const getSlots = (supabase, area_id) => loadSlots(supabase, area_id);

export const getFreeSlots = (supabase, area_id) =>
  loadSlots(supabase, area_id, true);

export const getNextSlot = async (supabase, area_id) => {
  const { data: area, error: areaError } = await supabase
    .from("areas")
    .select("area_number")
    .eq("area_id", area_id)
    .maybeSingle();

  if (areaError) {
    const dbError = new Error("Unable to check Area");
    dbError.statusCode = 500;
    dbError.cause = areaError;
    throw dbError;
  }

  if (!area) {
    const notFoundError = new Error("Area not Found");
    notFoundError.statusCode = 404;
    throw notFoundError;
  }

  const { data: lastSlot, error: slotError } = await supabase
    .from("slots")
    .select("position")
    .eq("area_id", area_id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (slotError) {
    const dbError = new Error("Unable to determine next Slot");
    dbError.statusCode = 500;
    dbError.cause = slotError;
    throw dbError;
  }

  const next_position = (lastSlot?.position ?? 0) + 1;
  const next_account_no = `A${area.area_number}-${next_position}`;

  return { next_position, next_account_no };
};
