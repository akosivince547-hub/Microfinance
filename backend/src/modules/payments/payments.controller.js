import {
  getPayments,
  getBorrowerPayments,
  getAreaPayments,
  getVerificationPayments,
} from "./payments.query.service.js";

export const listPayments = async (req, res, next) => {
  try {
    const {
      borrower_id,
      area_id,
      verification_id,
      date_from,
      date_to,
      limit = 100,
      offset = 0,
    } = req.validated.query;

    const filters = {};
    if (borrower_id) filters.borrower_id = borrower_id;
    if (verification_id) filters.verification_id = verification_id;
    if (date_from) filters.date_from = date_from;
    if (date_to) filters.date_to = date_to;
    if (limit) filters.limit = Number(limit);
    if (offset) filters.offset = Number(offset);

    // If area_id provided without verification_id, need to resolve
    if (area_id && !verification_id) {
      // This would need a date to resolve to verification_id
      // For now, return empty if area_id without date
      return res.status(200).json({
        success: true,
        message: "Payments loaded",
        data: { payments: [], total: 0 },
      });
    }

    const payments = await getPayments(req.supabase, filters);
    return res.status(200).json({
      success: true,
      message: "Payments loaded",
      data: { payments },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/borrowers/:borrower_id/payments
export const listBorrowerPayments = async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const { date_from, date_to, limit = 100, offset = 0 } = req.validated.query;
    const payments = await getBorrowerPayments(req.supabase, borrower_id, {
      date_from,
      date_to,
      limit: Number(limit),
      offset: Number(offset),
    });
    return res.status(200).json({
      success: true,
      message: "Borrower payments loaded",
      data: { payments },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/areas/:area_id/payments?date=...
export const listAreaPayments = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { date, limit = 100, offset = 0 } = req.validated.query;
    const payments = await getAreaPayments(req.supabase, area_id, {
      date,
      limit: Number(limit),
      offset: Number(offset),
    });
    return res.status(200).json({
      success: true,
      message: "Area payments loaded",
      data: { payments },
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/verifications/:verification_id/payments
export const listVerificationPayments = async (req, res, next) => {
  try {
    const { verification_id } = req.validated.params;
    const { limit = 100, offset = 0 } = req.validated.query;
    const payments = await getVerificationPayments(req.supabase, verification_id, {
      limit: Number(limit),
      offset: Number(offset),
    });
    return res.status(200).json({
      success: true,
      message: "Verification payments loaded",
      data: { payments },
    });
  } catch (error) {
    return next(error);
  }
};