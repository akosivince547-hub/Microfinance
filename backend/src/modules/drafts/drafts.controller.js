import {
  getDrafts,
  getAreaDraftTotal,
  saveDraft,
} from "./drafts.service.js";

// GET /api/areas/:area_id/drafts?date=...
export const listDrafts = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { date } = req.validated.query;
    const drafts = await getDrafts(req.supabase, area_id, date);
    const total = await getAreaDraftTotal(req.supabase, area_id, date);
    return res.status(200).json({
      success: true,
      message: "Drafts loaded",
      data: { drafts, total },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/areas/:area_id/drafts
export const saveDraftCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { borrower_id, amount, collection_date } = req.validated.body;
    const draft = await saveDraft(req.supabase, area_id, { borrower_id, amount, collection_date }, req.user.id);
    return res.status(201).json({
      success: true,
      message: "Draft saved",
      data: { draft },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/areas/:area_id/verify
export const verifyAreaCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { collection_date, counted_cash } = req.validated.body;

    // Call the verify_area RPC
    const { data, error } = await req.supabase.rpc("verify_area", {
      p_area_id: area_id,
      p_date: collection_date,
      p_counted_cash: counted_cash,
    });

    if (error) {
      const dbError = new Error(error.message || "Verification failed");
      if (error.code === "P0001") {
        // Custom exception from RPC (cash mismatch, vacant area, not secretary)
        dbError.statusCode = 400;
      } else if (error.code === "42501") {
        // RLS/permission error
        dbError.statusCode = 403;
      } else {
        dbError.statusCode = 500;
      }
      dbError.cause = error;
      throw dbError;
    }

    return res.status(200).json({
      success: true,
      message: "Area verified",
      data: { verification_id: data },
    });
  } catch (error) {
    return next(error);
  }
};