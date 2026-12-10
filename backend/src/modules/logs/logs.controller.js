import { getLogs, getLogById } from "./logs.service.js";

export const listLogs = async (req, res, next) => {
  try {
    const {
      action,
      date_from,
      date_to,
      area_id,
      borrower_id,
      collector_id,
      performed_by,
      limit = 100,
      offset = 0,
    } = req.validated.query;

    const filters = {};
    if (action) filters.action = action;
    if (date_from) filters.date_from = date_from;
    if (date_to) filters.date_to = date_to;
    if (area_id) filters.area_id = area_id;
    if (borrower_id) filters.borrower_id = borrower_id;
    if (collector_id) filters.collector_id = collector_id;
    if (performed_by) filters.performed_by = performed_by;
    if (limit) filters.limit = Number(limit);
    if (offset) filters.offset = Number(offset);

    const logs = await getLogs(req.supabase, filters);
    return res.status(200).json({
      success: true,
      message: "Logs loaded",
      data: { logs },
    });
  } catch (error) {
    return next(error);
  }
};

export const getLog = async (req, res, next) => {
  try {
    const { log_id } = req.validated.params;
    const log = await getLogById(req.supabase, log_id);
    return res.status(200).json({
      success: true,
      message: "Log loaded",
      data: { log },
    });
  } catch (error) {
    return next(error);
  }
};