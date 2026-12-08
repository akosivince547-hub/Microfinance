import {
  getSlots,
  getFreeSlots,
  getNextSlot as getNextSlotService,
} from "./slots.service.js";

export const listSlots = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const slots = await getSlots(req.supabase, area_id);
    return res.status(200).json({
      success: true,
      message: "Slots loaded",
      data: { slots },
    });
  } catch (error) {
    return next(error);
  }
};

export const listFreeSlots = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const slots = await getFreeSlots(req.supabase, area_id);
    return res.status(200).json({
      success: true,
      message: "Free slots loaded",
      data: { slots },
    });
  } catch (error) {
    return next(error);
  }
};

export const getNextSlot = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const nextSlot = await getNextSlotService(req.supabase, area_id);
    return res.status(200).json({
      success: true,
      message: "Next slot",
      data: nextSlot,
    });
  } catch (error) {
    return next(error);
  }
};
