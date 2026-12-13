export type WaterUnit = {
  id: string;
  title: string;
  previousReading: number;
  currentReading: number;
};

export type CommonAreaMode = "equal" | "by-consumption";

export type WaterAllocation = {
  unitId: string;
  title: string;
  consumption: number;
  unitCost: number;
  commonCost: number;
  total: number;
};

export function calculateWaterBill(
  billAmount: number,
  units: WaterUnit[],
  includeCommonArea: boolean,
  commonAreaConsumption = 0,
  commonAreaMode: CommonAreaMode = "equal"
): WaterAllocation[] {
  if (!Number.isFinite(billAmount) || billAmount < 0) throw new Error("مبلغ قبض معتبر نیست.");
  if (!units.length) throw new Error("هیچ واحدی ثبت نشده است.");
  if (!Number.isFinite(commonAreaConsumption) || commonAreaConsumption < 0) {
    throw new Error("مصرف مشاعات معتبر نیست.");
  }

  const consumptions = units.map((unit) => {
    const value = unit.currentReading - unit.previousReading;
    if (!Number.isFinite(value) || value < 0) throw new Error(`قرائت کنتور ${unit.title} نامعتبر است.`);
    return value;
  });
  const unitsTotal = consumptions.reduce((sum, value) => sum + value, 0);
  const common = includeCommonArea ? commonAreaConsumption : 0;
  const totalConsumption = unitsTotal + common;
  if (totalConsumption <= 0) throw new Error("مجموع مصرف باید بیشتر از صفر باشد.");

  const commonPool = billAmount * common / totalConsumption;
  const unitPool = billAmount - commonPool;
  const weights = commonAreaMode === "equal" ? units.map(() => 1) : consumptions;
  const weightTotal = weights.reduce((sum, value) => sum + value, 0);
  const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

  const rows = units.map((unit, index) => {
    const unitCost = unitPool * consumptions[index] / (unitsTotal || 1);
    const commonCost = common > 0 && weightTotal > 0 ? commonPool * weights[index] / weightTotal : 0;
    return {
      unitId: unit.id,
      title: unit.title,
      consumption: consumptions[index],
      unitCost: round(unitCost),
      commonCost: round(commonCost),
      total: round(unitCost + commonCost)
    };
  });

  const remainder = round(billAmount - rows.reduce((sum, row) => sum + row.total, 0));
  if (rows.length) rows[rows.length - 1].total = round(rows[rows.length - 1].total + remainder);
  return rows;
}