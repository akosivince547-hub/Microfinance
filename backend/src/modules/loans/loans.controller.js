import {
  getLoans,
  createReloan,
  createReactivation,
  createLoan,
} from "./loans.service.js";

export const listLoans = async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const loans = await getLoans(req.supabase, borrower_id);
    return res.status(200).json({
      success: true,
      message: "Loans loaded",
      data: { loans },
    });
  } catch (error) {
    return next(error);
  }
};

export const reloan = async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const { principal, term_days, start_date } = req.validated.body;
    const loan = await createReloan(req.supabase, borrower_id, { principal, term_days, start_date });
    return res.status(201).json({
      success: true,
      message: "Reloan created",
      data: { loan },
    });
  } catch (error) {
    return next(error);
  }
};

export const reactivate = async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const { principal, term_days, start_date, slot_id } = req.validated.body;
    const loan = await createReactivation(req.supabase, borrower_id, { principal, term_days, start_date, slot_id });
    return res.status(201).json({
      success: true,
      message: "Reactivation loan created",
      data: { loan },
    });
  } catch (error) {
    return next(error);
  }
};

export const createLoanCtrl = async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const { principal, term_days, loan_type, start_date } = req.validated.body;
    const loan = await createLoan(req.supabase, borrower_id, { principal, term_days, loan_type, start_date });
    return res.status(201).json({
      success: true,
      message: "Loan created",
      data: { loan },
    });
  } catch (error) {
    return next(error);
  }
};