import { createSupabaseClient } from "../../config/supabase.js";

const loanSelect = `
  loan_id,
  loan_type,
  principal,
  term_days,
  start_date,
  interest_rate,
  interest_amount,
  total_payable,
  due_date,
  opening_balance,
  current_balance,
  overdue_interest,
  overdue_interest_applied_on,
  fully_paid_on,
  is_current,
  created_at
`;

const toLoanView = (loan) => ({
  loan_id: loan.loan_id,
  loan_type: loan.loan_type,
  principal: loan.principal,
  term_days: loan.term_days,
  start_date: loan.start_date,
  interest_rate: loan.interest_rate,
  interest_amount: loan.interest_amount,
  total_payable: loan.total_payable,
  due_date: loan.due_date,
  opening_balance: loan.opening_balance,
  current_balance: loan.current_balance,
  overdue_interest: loan.overdue_interest,
  overdue_interest_applied_on: loan.overdue_interest_applied_on,
  fully_paid_on: loan.fully_paid_on,
  is_current: loan.is_current,
  created_at: loan.created_at,
});

// POST /api/borrowers/:borrower_id/reactivate
export const createReactivation = async (supabase, borrowerId, { principal, term_days, start_date, slot_id }) => {
  const loanStartDate = start_date || new Date().toISOString().split("T")[0];

  // 1. Get borrower's current slot
  const { data: currentSlot, error: slotCheckError } = await supabase
    .from("slots")
    .select("slot_id")
    .eq("current_borrower_id", borrowerId)
    .maybeSingle();

  if (slotCheckError) {
    const dbError = new Error("Unable to check borrower slot");
    dbError.statusCode = 500;
    dbError.cause = slotCheckError;
    throw dbError;
  }

  // 2. Resolve target slot
  let targetSlotId = slot_id;
  let areaId;

  if (!targetSlotId) {
    const { data: borrowerSlot, error: bsError } = await supabase
      .from("slots")
      .select("area_id")
      .eq("current_borrower_id", borrowerId)
      .maybeSingle();

    areaId = borrowerSlot?.area_id;

    if (!areaId && currentSlot) {
      const { data: prevSlot } = await supabase
        .from("slots")
        .select("area_id")
        .eq("slot_id", currentSlot.slot_id)
        .maybeSingle();
      areaId = prevSlot?.area_id;
    }

    if (!areaId) {
      const { data: anyArea } = await supabase
        .from("areas")
        .select("area_id")
        .limit(1)
        .maybeSingle();
      areaId = anyArea?.area_id;
    }

    if (!areaId) {
      const notFound = new Error("No area found for reactivation");
      notFound.statusCode = 404;
      throw notFound;
    }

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

  // 3. If still no slot, create new slot
  if (!targetSlotId) {
    const { data: area, error: areaError } = await supabase
      .from("areas")
      .select("area_number")
      .eq("area_id", areaId)
      .maybeSingle();

    if (areaError || !area) {
      const dbError = new Error("Unable to determine area for new slot");
      dbError.statusCode = 500;
      dbError.cause = areaError;
      throw dbError;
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

  // 4. Assign slot to borrower
  const { error: assignError } = await supabase
    .from("slots")
    .update({ current_borrower_id: borrowerId })
    .eq("slot_id", targetSlotId);

  if (assignError) {
    const dbError = new Error("Unable to assign slot for reactivation");
    dbError.statusCode = 500;
    dbError.cause = assignError;
    throw dbError;
  }

  // 5. Mark borrower active
  const { error: borrowerError } = await supabase
    .from("borrowers")
    .update({ status: "active", inactive_since: null })
    .eq("borrower_id", borrowerId);

  if (borrowerError) {
    const dbError = new Error("Unable to reactivate borrower");
    dbError.statusCode = 500;
    dbError.cause = borrowerError;
    throw dbError;
  }

  // 6. Create new reactivation loan
  const { data: loan, error: loanError } = await supabase
    .from("loans")
    .insert({
      borrower_id: borrowerId,
      loan_type: "reactivation",
      principal,
      term_days,
      start_date: loanStartDate,
      opening_balance: principal,
      current_balance: principal,
    })
    .select(loanSelect)
    .single();

  if (loanError) {
    const dbError = new Error("Unable to create reactivation loan");
    dbError.statusCode = 500;
    dbError.cause = loanError;
    throw dbError;
  }

  // 7. Log activity
  const { error: logError } = await supabase
    .from("activity_logs")
    .insert({
      action: "borrower_reactivated",
      borrower_id: borrowerId,
      details: `Reactivation: principal ${principal}, term ${term_days} days`,
    });

  if (logError) {
    console.warn("Failed to log reactivation activity:", logError.message);
  }

  return toLoanView(loan);
};