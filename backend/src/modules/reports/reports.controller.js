import {
  getDailySummary,
  getAreaReport,
  getMonthlyReport,
  getCollectorForm,
} from "./reports.query.service.js";

// GET /api/reports/daily-summary?date=...&area_id=...
export const getDailySummaryCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { date } = req.validated.query;
    const report = await getDailySummary(req.supabase, area_id, date);
    return res.status(200).json({
      success: true,
      message: "Daily summary loaded",
      data: report,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/reports/area-report/:area_id?date=...
export const getAreaReportCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { date } = req.validated.query;
    const report = await getAreaReport(req.supabase, area_id, date);
    return res.status(200).json({
      success: true,
      message: "Area report loaded",
      data: report,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/reports/monthly?year=...&month=...&area_id=...
export const getMonthlyReportCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { year, month } = req.validated.query;
    const report = await getMonthlyReport(req.supabase, area_id, year ? Number(year) : undefined, month ? Number(month) : undefined);
    return res.status(200).json({
      success: true,
      message: "Monthly report loaded",
      data: report,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/reports/collector-form/:area_id?date=...
export const getCollectorFormCtrl = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { date } = req.validated.query;
    const report = await getCollectorForm(req.supabase, area_id, date);
    return res.status(200).json({
      success: true,
      message: "Collector form loaded",
      data: report,
    });
  } catch (error) {
    return next(error);
  }
};