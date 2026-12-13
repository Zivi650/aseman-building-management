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
  commonAreaMode: CommonAreaMode = "equal"
): WaterAllocation[] {
  if (!Number.isFinite(billAmount) || billAmount < 0) {
    throw new Error("مبلغ قبض معتبر نیست.");
  }
  if (units.length === 0) throw new Error("هیچ واحدی ثبت نشده است.");

  const consumption = units.map((unit) => {
    const value = unit.currentReading - unit.previousReading;
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`قرائت کنتور واحد ${unit.title} نامعتبر است.`);
    }
    return value;
  });

  const totalConsumption = consumption.reduce((sum, value) => sum + value, 0);
  if (totalConsumption <= 0) {
    throw new Error("مجموع مصرف باید بیشتر از صفر باشد.");
  }

  const commonConsumption = includeCommonArea
    ? Math.max(0, totalConsumption * 0.0)
    : 0;
  const unitPool = billAmount;
  const commonPool = commonConsumption;
  const unitCosts = consumption.map((value) =>
    (unitPool * value) / totalConsumption
  );
  const commonCosts = units.map(() => 0);

  if (includeCommonArea && commonPool > 0) {
    const weights =
      commonAreaMode === "equal"
        ? units.map(() => 1)
        : consumption;
    const weightTotal = weights.reduce((sum, value) => sum + value, 0);
    weights.forEach((weight, index) => {
      commonCosts[index] = (commonPool * weight) / weightTotal;
    });
  }

  const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
  const rows = units.map((unit, index) => ({
    unitId: unit.id,
    title: unit.title,
    consumption: consumption[index],
    unitCost: round(unitCosts[index]),
    commonCost: round(commonCosts[index]),
    total: round(unitCosts[index] + commonCosts[index])
  }));

  const roundedTotal = rows.reduce((sum, row) => sum + row.total, 0);
  const remainder = round(billAmount - roundedTotal);
  if (rows.length && remainder !== 0) {
    rows[rows.length - 1].total = round(rows[rows.length - 1].total + remainder);
  }
  return rows;
}