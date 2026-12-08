import {
  getCollectors,
  createCollector,
  removeCollector,
  setCollectorArea,
} from "./collectors.service.js";

export const listCollectors = async (req, res, next) => {
  try {
    const collectors = await getCollectors(req.supabase);
    return res.status(200).json({
      success: true,
      message: "Collectors loaded",
      data: { collectors },
    });
  } catch (error) {
    return next(error);
  }
};

export const addCollector = async (req, res, next) => {
  try {
    const collector = await createCollector(req.supabase, req.validated.body);
    return res.status(201).json({
      success: true,
      message: "Collector added",
      data: { collector },
    });
  } catch (error) {
    return next(error);
  }
};

export const markCollectorRemoved = async (req, res, next) => {
  try {
    const { collector_id } = req.validated.params;
    const collector = await removeCollector(req.supabase, collector_id);
    return res.status(200).json({
      success: true,
      message: "Collector marked as removed",
      data: { collector },
    });
  } catch (error) {
    return next(error);
  }
};

export const assignCollectorArea = async (req, res, next) => {
  try {
    const { collector_id } = req.validated.params;
    const { area_id } = req.validated.body;
    const assignment = await setCollectorArea(
      req.supabase,
      collector_id,
      area_id,
    );
    return res.status(200).json({
      success: true,
      message: area_id ? "Collector assigned to area" : "Collector unassigned",
      data: { assignment },
    });
  } catch (error) {
    return next(error);
  }
};
