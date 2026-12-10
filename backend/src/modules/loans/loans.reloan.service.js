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

// Get tomorrow's date in YYYY-MM-DD format
const getTomorrowDate = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
};

// POST /api/borrowers/:borrower_id/reloan
export const createReloan = async (
  supabase,
  borrowerId,
  { principal, term_days, start_date },
) => {
  const loanStartDate = start_date || getTomorrowDate();

  // 1. Get current loan and check it's fully paid
  const { data: currentLoan, error: fetchError } = await supabase
    .from("loans")
    .select("loan_id, current_balance")
    .eq("borrower_id", borrowerId)
    .eq("is_current", true)
    .maybeSingle();

  if (fetchError) {
    const dbError = new Error("Unable to check current loan");
    dbError.statusCode = 500;
    dbError.cause = fetchError;
    throw dbError;
  }

  if (!currentLoan) {
    const notFound = new Error("No current loan found for this borrower");
    notFound.statusCode = 404;
    throw notFound;
  }

  // 2. Reloan only allowed if current loan is fully paid (balance = 0)
  if (Number(currentLoan.current_balance) > 0) {
    const conflict = new Error("Cannot reloan: current loan still has outstanding balance");
    conflict.statusCode = 409;
    throw conflict;
  }

  // 3. Mark current loan as not current
  const { error: updateError } = await supabase
    .from("loans")
    .update({ is_current: false })
    .eq("borrower_id", borrowerId)
    .eq("is_current", true);

  if (updateError) {
    const dbError = new Error("Unable to close current loan");
    dbError.statusCode = 500;
    dbError.cause = updateError;
    throw dbError;
  }

  // 4. Create new reloan
  const { data: loan, error: loanError } = await supabase
    .from("loans")
    .insert({
      borrower_id: borrowerId,
      loan_type: "reloan",
      principal,
      term_days,
      start_date: loanStartDate,
      opening_balance: principal,
      current_balance: principal,
    })
    .select(loanSelect)
    .single();

  if (loanError) {
    const dbError = new Error("Unable to create reloan");
    dbError.statusCode = 500;
    dbError.cause = loanError;
    throw dbError;
  }

  // 5. Log activity
  const { error: logError } = await supabase.from("activity_logs").insert({
    action: "loan_reloaned",
    borrower_id: borrowerId,
    details: `Reloan: principal ${principal}, term ${term_days} days`,
  });

  if (logError) {
    console.warn("Failed to log reloan activity:", logError.message);
  }

  return toLoanView(loan);
};