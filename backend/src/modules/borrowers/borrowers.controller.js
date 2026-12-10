import {
  getBorrowers,
  addBorrower,
  setBorrowerInactive,
  editBorrowerName,
} from "./borrowers.service.js";

export const listBorrowers = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const borrowers = await getBorrowers(req.supabase, area_id);
    return res.status(200).json({
      success: true,
      message: "Borrowers loaded",
      data: { borrowers },
    });
  } catch (error) {
    return next(error);
  }
};

export const addBorrowerCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { full_name, slot_id } = req.validated.body;
    const borrower = await addBorrower(req.supabase, {
      areaId: area_id,
      full_name,
      slot_id,
    });
    return res.status(201).json({
      success: true,
      message: "Borrower added",
      data: { borrower },
    });
  } catch (error) {
    return next(error);
  }
};

export const setBorrowerInactiveCtrl = async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const borrower = await setBorrowerInactive(req.supabase, borrower_id);
    return res.status(200).json({
      success: true,
      message: "Borrower set inactive",
      data: { borrower },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateBorrowerNameCtrl= async (req, res, next) => {
  try {
    const { borrower_id } = req.validated.params;
    const { full_name } = req.validated.body;
    const borrower = await editBorrowerName(
      req.supabase,
      borrower_id,
      full_name,
    );
    return res.status(200).json({
      success: true,
      message: "Borrower Updated",
      data: { borrower },
    });
  } catch (error) {
    return next(error);
  }
};
