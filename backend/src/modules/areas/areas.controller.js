import {
  getAreas,
  createArea as createdAreaService,
  assignCollector as assignCollectorService,
} from "./areas.service.js";

export const listAreas = async (req, res, next) => {
  try {
    const areas = await getAreas(req.supabase);

    return res.status(200).json({
      success: true,
      message: "Areas loaded",
      data: { areas },
    });
  } catch (error) {
    return next(error);
  }
};

//Create Area
export const createArea = async (req, res, next) => {
  try {
    const area = await createdAreaService(req.supabase, req.validated.body);
    return res.status(201).json({
      success: true,
      message: "Area created",
      data: { area },
    });
  } catch (error) {
    return next(error);
  }
};

//Assign Collector
export const assignCollector = async (req, res, next) => {
  try {
    const { area_id } = req.validated.params;
    const { collector_id } = req.validated.body;

    const area = await assignCollectorService(
      req.supabase,
      area_id,
      collector_id,
    );

    return res.status(200).json({
      success: true,
      message: collector_id ? "Collector assigned" : "Collector unassigned",
      data: { area },
    });
  } catch (error) {
    return next(error);
  }
};