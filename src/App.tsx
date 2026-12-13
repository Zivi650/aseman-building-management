import { useMemo, useState } from "react";
import { calculateWaterBill, type WaterUnit } from "./water";

const demoUnits: WaterUnit[] = [
  { id: "1", title: "واحد ۱", previousReading: 120, currentReading: 138 },
  { id: "2", title: "واحد ۲", previousReading: 95, currentReading: 110 },
  { id: "3", title: "واحد ۳", previousReading: 210, currentReading: 239 },
  { id: "4", title: "واحد ۴", previousReading: 75, currentReading: 90 }
];

const money = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(Math.round(value)) + " تومان";

export default function App() {
  const [page, setPage] = useState("نمای کلی");
  const [amount, setAmount] = useState("480000");
  const [includeCommon, setIncludeCommon] = useState(false);
  const [commonConsumption, setCommonConsumption] = useState("0");
  const [commonMode, setCommonMode] = useState<"equal" | "by-consumption">("equal");
  const [units, setUnits] = useState(demoUnits);
  const [notice, setNotice] = useState("");

  const allocations = useMemo(() => {
    try {
      return calculateWaterBill(Number(amount), units, includeCommon, Number(commonConsumption), commonMode);
    } catch {
      return [];
    }
  }, [amount, units, includeCommon]);

  const nav = ["نمای کلی", "مدیریت آب", "امور مالی", "ساکنان", "هیئت‌مدیره", "تأسیسات", "خرید و تدارکات"];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">آ</span><div><strong>آسمان</strong><small>مدیریت هوشمند ساختمان</small></div></div>
        <div className="side-label">منوی اصلی</div>
        <nav>{nav.map((item, index) => <button key={item} className={page === item ? "nav-item active" : "nav-item"} onClick={() => setPage(item)}><span>{["⌂","◉","▤","♙","♧","⚙","▣"][index]}</span>{item}</button>)}</nav>
        <div className="sidebar-bottom"><span className="status-dot" /> نسخه نمایشی سامانه</div>
      </aside>

      <main className="main">
        <header className="topbar"><div><span className="eyebrow">پنل مدیریت</span><h1>{page}</h1></div><div className="profile"><div className="avatar">م</div><div><b>مدیر ساختمان</b><small>ساختمان آسمان</small></div><span>⌄</span></div></header>

        {page === "مدیریت آب" ? (
          <section className="content">
            <div className="section-heading"><div><h2>محاسبه و تقسیم قبض آب</h2><p>تخصیص هزینه بر اساس مصرف ثبت‌شده کنتور هر واحد</p></div><span className="tag">محاسبه آزمایشی</span></div>
            <div className="water-form card">
              <label>مبلغ کل قبض (تومان)<input value={amount} inputMode="numeric" onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} /></label>
              <label className="check-row"><input type="checkbox" checked={includeCommon} onChange={(e) => setIncludeCommon(e.target.checked)} /> احتساب مصرف مشاعات</label>
              <div className="common-controls"><label>مصرف کنتور مشاعات (مترمکعب)<input type="number" min="0" value={commonConsumption} onChange={(e) => setCommonConsumption(e.target.value)} disabled={!includeCommon} /></label><label>روش تقسیم هزینه مشاعات<select value={commonMode} onChange={(e) => setCommonMode(e.target.value as "equal" | "by-consumption")} disabled={!includeCommon}><option value="equal">مساوی بین واحدها</option><option value="by-consumption">متناسب با مصرف واحدها</option></select></label></div><p className="hint">با فعال‌کردن مشاعات، مصرف کنتور مشاعات از کل مصرف کسر و هزینه آن طبق روش انتخابی توزیع می‌شود.</p>
              <div className="table-wrap"><table><thead><tr><th>واحد</th><th>قرائت قبلی</th><th>قرائت فعلی</th><th>مصرف</th><th>سهم مشاعات</th><th>مبلغ قابل پرداخت</th></tr></thead><tbody>
                {units.map((unit, index) => <tr key={unit.id}><td>{unit.title}</td><td><input className="table-input" type="number" value={unit.previousReading} onChange={(e) => setUnits((old) => old.map((u, i) => i === index ? {...u, previousReading: Number(e.target.value)} : u))} /></td><td><input className="table-input" type="number" value={unit.currentReading} onChange={(e) => setUnits((old) => old.map((u, i) => i === index ? {...u, currentReading: Number(e.target.value)} : u))} /></td><td>{allocations[index]?.consumption ?? "—"}</td><td>{allocations[index] ? money(allocations[index].commonCost) : "—"}</td><td className="amount">{allocations[index] ? money(allocations[index].total) : "—"}</td></tr>)}
              </tbody></table></div>
              <div className="form-footer"><span>جمع تخصیص: <b>{money(allocations.reduce((sum, row) => sum + row.total, 0))}</b></span><button className="primary" onClick={() => setNotice("محاسبه انجام شد؛ این نسخه نمایشی هنوز اطلاعات را ذخیره نمی‌کند.")}>محاسبه و بررسی</button></div>
              {notice && <p className="notice">{notice}</p>}
            </div>
          </section>
        ) : (
          <section className="content">
            <div className="welcome"><div><span className="eyebrow light">خوش آمدید</span><h2>مدیریت ساختمان، ساده و شفاف</h2><p>اطلاعات و امور ساختمان را از یک پنل یکپارچه دنبال کنید.</p></div><div className="welcome-icon">⌂</div></div>
            <div className="stats"><article className="stat card"><span>تعداد واحدها</span><strong>۴</strong><small>داده نمونه</small></article><article className="stat card"><span>وضعیت قبض آب</span><strong>آماده محاسبه</strong><small>بر اساس قرائت کنتورها</small></article><article className="stat card"><span>اعلانات جدید</span><strong>۰</strong><small>فعلاً اعلانی ثبت نشده</small></article></div>
            <div className="section-heading"><div><h2>دسترسی سریع</h2><p>برای شروع یکی از بخش‌های زیر را انتخاب کنید.</p></div></div>
            <div className="quick-grid">{nav.slice(1).map((item, i) => <button className="quick-card card" key={item} onClick={() => setPage(item)}><span>{["◉","▤","♙","♧","⚙","▣"][i]}</span><b>{item}</b><small>ورود به بخش</small></button>)}</div>
            <p className="demo-note">این نسخه اولیه نمایشی است؛ اطلاعات نمونه‌اند و هنوز به پایگاه داده یا سامانه ورود کاربران متصل نشده‌اند.</p>
          </section>
        )}
      </main>
    </div>
  );
}