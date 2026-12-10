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


export const getLoans = async (supabase, borrowerId) => {
  const { data, error } = await supabase
    .from("loans")
    .select(loanSelect)
    .eq("borrower_id", borrowerId)
    .order("created_at", { ascending: false });

  if (error) {
    const dbError = new Error("Unable to load loans");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? []).map(toLoanView);
};