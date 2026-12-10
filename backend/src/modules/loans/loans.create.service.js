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


export const getTomorrowDate = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
};

export const createLoan = async (
  supabase,
  borrowerId,
  { principal, term_days, loan_type, start_date },
) => {

  const loanStartDate = start_date || getTomorrowDate();

  // 1. Check if borrower already has a current loan
  const { data: existingLoan, error: checkError } = await supabase
    .from("loans")
    .select("loan_id")
    .eq("borrower_id", borrowerId)
    .eq("is_current", true)
    .maybeSingle();

  if (checkError) {
    const dbError = new Error("Unable to check existing loans");
    dbError.statusCode = 500;
    dbError.cause = checkError;
    throw dbError;
  }

  if (existingLoan) {
    const conflict = new Error(
      "Borrower already has a current loan. Use reloan instead.",
    );
    conflict.statusCode = 409;
    throw conflict;
  }

  // 2. Create new loan
  const { data: loan, error: loanError } = await supabase
    .from("loans")
    .insert({
      borrower_id: borrowerId,
      loan_type: loan_type || "new",
      principal,
      term_days,
      start_date: loanStartDate,
      opening_balance: principal,
      current_balance: principal,
    })
    .select(loanSelect)
    .single();

  if (loanError) {
    const dbError = new Error("Unable to create loan");
    dbError.statusCode = 500;
    dbError.cause = loanError;
    throw dbError;
  }

  // 3. Log activity
  const { error: logError } = await supabase.from("activity_logs").insert({
    action: "borrower_added",
    borrower_id: borrowerId,
    details: `New loan: principal ${principal}, term ${term_days} days, type ${loan_type || "new"}`,
  });

  if (logError) {
    console.warn("Failed to log loan creation:", logError.message);
  }

  return toLoanView(loan);
};
