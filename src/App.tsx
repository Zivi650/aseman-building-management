import { useMemo, useState, type FormEvent } from "react";
import { calculateWaterBill, type WaterUnit } from "./water";
import OperationsHub from "./operations";

type Resident = { id: number; unit: string; name: string; phone: string; role: string; };
type Transaction = { id: number; title: string; category: string; amount: number; date: string; };
type Resolution = { id: number; title: string; detail: string; date: string; };
type Role = "مدیر"|"حسابدار"|"عضو هیئت‌مدیره"|"مسئول خرید"|"مسئول تأسیسات"|"مسئول فضای سبز"|"ساکن";
type WorkItem = {id:number; title:string; place:string; detail:string; priority:string; status:string; date:string};
type BuyItem = {id:number; title:string; qty:number; cost:number; supplier:string; status:string; date:string};

const demoUnits: WaterUnit[] = [
  { id: "1", title: "واحد ۱", previousReading: 120, currentReading: 138 },
  { id: "2", title: "واحد ۲", previousReading: 95, currentReading: 110 },
  { id: "3", title: "واحد ۳", previousReading: 210, currentReading: 239 },
  { id: "4", title: "واحد ۴", previousReading: 75, currentReading: 90 }
];
const money=(value:number)=>new Intl.NumberFormat("fa-IR").format(Math.round(value))+" تومان";
const today=()=>new Date().toLocaleDateString("fa-IR");

export default function App() {
  const [page,setPage]=useState("نمای کلی");
  const [role,setRole]=useState<Role>("مدیر");
  const [financeForResidents,setFinanceForResidents]=useState(false);
  const [board,setBoard]=useState([{id:1,name:"مریم احمدی",active:true},{id:2,name:"حسین کریمی",active:false}]);
  const [boardName,setBoardName]=useState("");
  const [work,setWork]=useState<WorkItem[]>([]);
  const [buy,setBuy]=useState<BuyItem[]>([]);
  const [workForm,setWorkForm]=useState({title:"",place:"",detail:"",priority:"عادی"});
  const [buyForm,setBuyForm]=useState({title:"",qty:"1",cost:"",supplier:""});
  const [amount,setAmount]=useState("480000");
  const [includeCommon,setIncludeCommon]=useState(false);
  const [commonConsumption,setCommonConsumption]=useState("0");
  const [commonMode,setCommonMode]=useState<"equal"|"by-consumption">("equal");
  const [units,setUnits]=useState(demoUnits);
  const [notice,setNotice]=useState("");
  const [residents,setResidents]=useState<Resident[]>([
    {id:1,unit:"۱",name:"علی رضایی",phone:"—",role:"مالک"},
    {id:2,unit:"۲",name:"مریم احمدی",phone:"—",role:"مستأجر"},
    {id:3,unit:"۳",name:"حسین کریمی",phone:"—",role:"مالک"}
  ]);
  const [transactions,setTransactions]=useState<Transaction[]>([
    {id:1,title:"قبض آب دوره جاری",category:"آب",amount:480000,date:today()},
    {id:2,title:"نظافت راه‌پله",category:"خدمات",amount:850000,date:today()}
  ]);
  const [resolutions,setResolutions]=useState<Resolution[]>([
    {id:1,title:"برگزاری جلسه هیئت‌مدیره",detail:"زمان جلسه از طریق تابلوی اعلانات اطلاع‌رسانی می‌شود.",date:today()}
  ]);
  const [residentForm,setResidentForm]=useState({unit:"",name:"",phone:"",role:"مالک"});
  const [transactionForm,setTransactionForm]=useState({title:"",category:"شارژ",amount:""});
  const [resolutionForm,setResolutionForm]=useState({title:"",detail:""});
  const allocations=useMemo(()=>{
    try{return calculateWaterBill(Number(amount),units,includeCommon,Number(commonConsumption),commonMode);}
    catch{return [];}
  },[amount,units,includeCommon,commonConsumption,commonMode]);
  const nav=["نمای کلی","مدیریت آب","امور مالی","ساکنان","هیئت‌مدیره","تأسیسات","خرید و تدارکات","مدیریت دسترسی","حساب کاربری و پرداخت","درخواست‌ها و گزارش‌ها","اسناد و مدارک","چک‌لیست‌ها","فضای سبز"];
  const updateUnit=(index:number,key:"previousReading"|"currentReading",value:number)=>setUnits(old=>old.map((u,i)=>i===index?{...u,[key]:value}:u));

  function addResident(e:FormEvent){
    e.preventDefault();
    if(!residentForm.unit.trim()||!residentForm.name.trim())return;
    setResidents(old=>[...old,{...residentForm,id:Date.now()}]);
    setResidentForm({unit:"",name:"",phone:"",role:"مالک"});
    setNotice("ساکن به فهرست نمایشی اضافه شد.");
  }
  function addTransaction(e:React.FormEvent){
    e.preventDefault();
    const value=Number(transactionForm.amount);
    if(!transactionForm.title.trim()||!Number.isFinite(value)||value<=0)return;
    setTransactions(old=>[{...transactionForm,amount:value,id:Date.now(),date:today()},...old]);
    setTransactionForm({title:"",category:"شارژ",amount:""});
    setNotice("تراکنش به فهرست نمایشی اضافه شد.");
  }
  function addWork(e:FormEvent){e.preventDefault();if(!workForm.title.trim()||!workForm.place.trim())return;setWork(old=>[{...workForm,id:Date.now(),status:"جدید",date:today()},...old]);setWorkForm({title:"",place:"",detail:"",priority:"عادی"});setNotice("درخواست تأسیسات ثبت شد.");}
  function addBuy(e:FormEvent){e.preventDefault();const qty=Number(buyForm.qty),cost=Number(buyForm.cost);if(!buyForm.title.trim()||!Number.isInteger(qty)||qty<1||!Number.isFinite(cost)||cost<0)return;setBuy(old=>[{...buyForm,qty,cost,id:Date.now(),status:"در انتظار تأیید",date:today()},...old]);setBuyForm({title:"",qty:"1",cost:"",supplier:""});setNotice("درخواست خرید ثبت شد.");}
  function addMember(e:FormEvent){e.preventDefault();if(!boardName.trim())return;setBoard(old=>[...old,{id:Date.now(),name:boardName.trim(),active:true}]);setBoardName("");setNotice("عضو با دسترسی فعال اضافه شد.");}
  function addResolution(e:React.FormEvent){
    e.preventDefault();
    if(!resolutionForm.title.trim())return;
    setResolutions(old=>[{...resolutionForm,id:Date.now(),date:today()},...old]);
    setResolutionForm({title:"",detail:""});
    setNotice("مصوبه در تابلوی نمایشی ثبت شد.");
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">آ</span><div><strong>آسمان</strong><small>مدیریت هوشمند ساختمان</small></div></div>
      <div className="side-label">منوی اصلی</div>
      <nav>{nav.map((item,index)=><button key={item} className={page===item?"nav-item active":"nav-item"} onClick={()=>{setPage(item);setNotice("");}}><span>{["⌂","◉","▤","♙","♧","⚙","▣","⚿","✉","▧","▤","☑","♣"][index]}</span>{item}</button>)}</nav>
      <div className="sidebar-bottom"><span className="status-dot"/> نسخه نمایشی سامانه</div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">پنل مدیریت</span><h1>{page}</h1></div><div className="profile"><div className="avatar">م</div><div><b>{role}</b><small>نقش آزمایشی فعال</small></div><select value={role} onChange={e=>setRole(e.target.value as Role)} aria-label="انتخاب نقش">{(["مدیر","حسابدار","عضو هیئت‌مدیره","مسئول خرید","مسئول تأسیسات","مسئول فضای سبز","ساکن"] as Role[]).map(x=><option key={x}>{x}</option>)}</select></div></header>
      <section className="content">
        {page==="نمای کلی"&&<>
          <div className="welcome"><div><span className="eyebrow light">خوش آمدید</span><h2>مدیریت ساختمان، ساده و شفاف</h2><p>اطلاعات و امور ساختمان را از یک پنل یکپارچه دنبال کنید.</p></div><div className="welcome-icon">⌂</div></div>
          <div className="stats">
            <article className="stat card"><span>واحدهای تعریف‌شده</span><strong>{units.length.toLocaleString("fa-IR")}</strong><small>نمونه اولیه</small></article>
            <article className="stat card"><span>ساکنان ثبت‌شده</span><strong>{residents.length.toLocaleString("fa-IR")}</strong><small>در فهرست نمایشی</small></article>
            <article className="stat card"><span>تراکنش‌های ثبت‌شده</span><strong>{transactions.length.toLocaleString("fa-IR")}</strong><small>در این نشست</small></article>
          </div>
          <div className="section-heading"><div><h2>تابلوی اعلانات و مصوبات</h2><p>آخرین موارد ثبت‌شده</p></div><button className="text-button" onClick={()=>setPage("هیئت‌مدیره")}>مشاهده همه</button></div>
          <div className="card list-card">{resolutions.slice(0,3).map(r=><div className="list-row" key={r.id}><div><b>{r.title}</b><small>{r.detail||"بدون توضیحات"}</small></div><time>{r.date}</time></div>)}</div>
          <div className="section-heading spaced"><div><h2>دسترسی سریع</h2><p>ورود به بخش‌های سامانه</p></div></div>
          <div className="quick-grid">{nav.slice(1).map((item,i)=><button className="quick-card card" key={item} onClick={()=>setPage(item)}><span>{["◉","▤","♙","♧","⚙","▣","✉","▧","▤","☑","♣"][i]}</span><b>{item}</b><small>ورود به بخش</small></button>)}</div>
        </>}
        {page==="مدیریت آب"&&<>
          <div className="section-heading"><div><h2>محاسبه و تقسیم قبض آب</h2><p>هزینه بر اساس مصرف واقعی کنتور واحدها و مشاعات</p></div><span className="tag">محاسبه آزمایشی</span></div>
          <div className="card water-form">
            <label className="field-label">مبلغ کل قبض (تومان)<input value={amount} inputMode="numeric" onChange={e=>setAmount(e.target.value.replace(/[^0-9]/g,""))}/></label>
            <label className="check-row"><input type="checkbox" checked={includeCommon} onChange={e=>setIncludeCommon(e.target.checked)}/> احتساب مصرف مشاعات</label>
            <div className="common-controls">
              <label>مصرف کنتور مشاعات (مترمکعب)<input type="number" min="0" value={commonConsumption} disabled={!includeCommon} onChange={e=>setCommonConsumption(e.target.value)}/></label>
              <label>روش تقسیم هزینه مشاعات<select value={commonMode} disabled={!includeCommon} onChange={e=>setCommonMode(e.target.value as "equal"|"by-consumption")}><option value="equal">مساوی بین واحدها</option><option value="by-consumption">متناسب با مصرف واحدها</option></select></label>
            </div>
            <p className="hint">هزینه مصرف اختصاصی بر اساس قرائت هر واحد محاسبه می‌شود؛ هزینه مشاعات جداگانه طبق روش انتخابی تقسیم خواهد شد.</p>
            <div className="table-wrap"><table><thead><tr><th>واحد</th><th>قرائت قبلی</th><th>قرائت فعلی</th><th>مصرف</th><th>سهم مشاعات</th><th>مبلغ نهایی</th></tr></thead><tbody>
              {units.map((u,i)=><tr key={u.id}><td>{u.title}</td><td><input className="table-input" type="number" value={u.previousReading} onChange={e=>updateUnit(i,"previousReading",Number(e.target.value))}/></td><td><input className="table-input" type="number" value={u.currentReading} onChange={e=>updateUnit(i,"currentReading",Number(e.target.value))}/></td><td>{allocations[i]?.consumption??"—"}</td><td>{allocations[i]?money(allocations[i].commonCost):"—"}</td><td className="amount">{allocations[i]?money(allocations[i].total):"—"}</td></tr>)}
            </tbody></table></div>
            <div className="form-footer"><span>جمع تخصیص: <b>{money(allocations.reduce((s,r)=>s+r.total,0))}</b></span><button className="primary" onClick={()=>setNotice(allocations.length?"محاسبه انجام شد؛ برای ثبت قطعی و ذخیره‌سازی به نسخه بعد نیاز است.":"اطلاعات قبض یا قرائت کنتورها را بررسی کنید.")}>محاسبه و بررسی</button></div>
          </div>
        </>}
        {page==="ساکنان"&&<>
          <div className="section-heading"><div><h2>مدیریت ساکنان و واحدها</h2><p>ثبت اولیه مالک یا مستأجر برای هر واحد</p></div><span className="tag">{residents.length.toLocaleString("fa-IR")} ساکن</span></div>
          <form className="card entry-form" onSubmit={addResident}>
            <label>شماره واحد<input value={residentForm.unit} onChange={e=>setResidentForm({...residentForm,unit:e.target.value})} placeholder="مثلاً ۵" required/></label>
            <label>نام و نام خانوادگی<input value={residentForm.name} onChange={e=>setResidentForm({...residentForm,name:e.target.value})} placeholder="نام ساکن" required/></label>
            <label>شماره تماس<input value={residentForm.phone} onChange={e=>setResidentForm({...residentForm,phone:e.target.value})} placeholder="اختیاری"/></label>
            <label>نوع سکونت<select value={residentForm.role} onChange={e=>setResidentForm({...residentForm,role:e.target.value})}><option>مالک</option><option>مستأجر</option></select></label>
            <button className="primary">افزودن ساکن</button>
          </form>
          <div className="card table-wrap"><table><thead><tr><th>واحد</th><th>نام</th><th>تماس</th><th>نوع سکونت</th></tr></thead><tbody>{residents.map(r=><tr key={r.id}><td>{r.unit}</td><td>{r.name}</td><td>{r.phone||"—"}</td><td><span className="soft-tag">{r.role}</span></td></tr>)}</tbody></table></div>
        </>}
        {page==="امور مالی"&&<>{role==="مدیر"||role==="حسابدار"||(role==="ساکن"&&financeForResidents)?<>
          <div className="section-heading"><div><h2>دفتر مالی ساختمان</h2><p>ثبت آزمایشی درآمدها و هزینه‌ها</p></div><span className="tag">غیرقطعی</span></div>
          <div className="stats"><article className="stat card"><span>جمع مبالغ ثبت‌شده</span><strong>{money(transactions.reduce((s,t)=>s+t.amount,0))}</strong><small>بدون تفکیک دریافت و پرداخت</small></article><article className="stat card"><span>تعداد تراکنش‌ها</span><strong>{transactions.length.toLocaleString("fa-IR")}</strong><small>داده همین نشست</small></article></div>
          <form className="card entry-form" onSubmit={addTransaction}>
            <label>شرح تراکنش<input value={transactionForm.title} onChange={e=>setTransactionForm({...transactionForm,title:e.target.value})} placeholder="مثلاً تعمیر آسانسور" required/></label>
            <label>دسته‌بندی<select value={transactionForm.category} onChange={e=>setTransactionForm({...transactionForm,category:e.target.value})}><option>شارژ</option><option>آب</option><option>برق</option><option>گاز</option><option>تعمیرات</option><option>خدمات</option><option>سایر</option></select></label>
            <label>مبلغ (تومان)<input type="number" min="1" value={transactionForm.amount} onChange={e=>setTransactionForm({...transactionForm,amount:e.target.value})} required/></label>
            <button className="primary">ثبت تراکنش</button>
          </form>
          <div className="card table-wrap"><table><thead><tr><th>شرح</th><th>دسته‌بندی</th><th>تاریخ</th><th>مبلغ</th></tr></thead><tbody>{transactions.map(t=><tr key={t.id}><td>{t.title}</td><td>{t.category}</td><td>{t.date}</td><td className="amount">{money(t.amount)}</td></tr>)}</tbody></table></div>
          </>:<div className="card placeholder-panel">دسترسی مالی برای نقش فعلی فعال نیست.</div>}</>}
        {page==="هیئت‌مدیره"&&<>{["مدیر","حسابدار","عضو هیئت‌مدیره"].includes(role)?<>
          <div className="section-heading"><div><h2>مصوبات و اطلاعیه‌های هیئت‌مدیره</h2><p>ثبت و نمایش موارد در تابلوی اعلانات</p></div><span className="tag">تابلوی اعلانات</span></div>
          <form className="card entry-form resolution-form" onSubmit={addResolution}>
            <label>عنوان مصوبه یا اطلاعیه<input value={resolutionForm.title} onChange={e=>setResolutionForm({...resolutionForm,title:e.target.value})} placeholder="عنوان جلسه یا تصمیم" required/></label>
            <label className="wide-field">توضیحات<textarea value={resolutionForm.detail} onChange={e=>setResolutionForm({...resolutionForm,detail:e.target.value})} rows={3} placeholder="متن مصوبه و جزئیات"/></label>
            <button className="primary">ثبت و انتشار در تابلو</button>
          </form>
          <div className="card list-card">{resolutions.map(r=><article className="resolution-item" key={r.id}><div className="resolution-date">{r.date}</div><h3>{r.title}</h3><p>{r.detail||"بدون توضیحات تکمیلی"}</p></article>)}</div>
          </>:<div className="card placeholder-panel">این بخش برای مدیر، حسابدار و عضو هیئت‌مدیره فعال است.</div>}</>}
        {page === "تأسیسات" && (
          <div className="page-section">
            {["مدیر", "مسئول تأسیسات"].includes(role) ? (
              <>
                <div className="section-heading">
                  <div><h2>درخواست‌های تأسیسات</h2><p>ثبت خرابی، سرویس و پیگیری وضعیت تجهیزات</p></div>
                  <span className="tag">{work.length} درخواست</span>
                </div>
                <form className="card entry-form" onSubmit={addWork}>
                  <label>عنوان درخواست<input required value={workForm.title} onChange={e => setWorkForm({ ...workForm, title: e.target.value })} placeholder="مثلاً خرابی پمپ" /></label>
                  <label>تجهیز یا محل<input required value={workForm.place} onChange={e => setWorkForm({ ...workForm, place: e.target.value })} placeholder="موتورخانه، آسانسور..." /></label>
                  <label>اولویت<select value={workForm.priority} onChange={e => setWorkForm({ ...workForm, priority: e.target.value })}><option>عادی</option><option>مهم</option><option>فوری</option></select></label>
                  <label>شرح<input value={workForm.detail} onChange={e => setWorkForm({ ...workForm, detail: e.target.value })} /></label>
                  <button className="primary">ثبت درخواست</button>
                </form>
                <div className="card table-wrap">
                  <table><thead><tr><th>عنوان</th><th>محل</th><th>اولویت</th><th>تاریخ</th><th>وضعیت</th></tr></thead>
                    <tbody>{work.map(x => <tr key={x.id}><td>{x.title}<br />{x.detail}</td><td>{x.place}</td><td>{x.priority}</td><td>{x.date}</td><td><select value={x.status} onChange={e => setWork(old => old.map(y => y.id === x.id ? { ...y, status: e.target.value } : y))}><option>جدید</option><option>در حال پیگیری</option><option>انجام‌شده</option><option>لغوشده</option></select></td></tr>)}</tbody>
                  </table>
                </div>
              </>
            ) : <div className="card placeholder-panel">این بخش برای مدیر و مسئول تأسیسات فعال است.</div>}
          </div>
        )}
        {page === "خرید و تدارکات" && (
          <div className="page-section">
            {["مدیر", "مسئول خرید"].includes(role) ? (
              <>
                <div className="section-heading">
                  <div><h2>درخواست‌های خرید</h2><p>ثبت نیاز، برآورد هزینه و تأیید مدیر</p></div>
                  <span className="tag">{buy.length} درخواست</span>
                </div>
                <form className="card entry-form" onSubmit={addBuy}>
                  <label>کالا یا خدمت<input required value={buyForm.title} onChange={e => setBuyForm({ ...buyForm, title: e.target.value })} /></label>
                  <label>تعداد<input type="number" min="1" step="1" required value={buyForm.qty} onChange={e => setBuyForm({ ...buyForm, qty: e.target.value })} /></label>
                  <label>هزینه تخمینی (تومان)<input type="number" min="0" required value={buyForm.cost} onChange={e => setBuyForm({ ...buyForm, cost: e.target.value })} /></label>
                  <label>تأمین‌کننده<input value={buyForm.supplier} onChange={e => setBuyForm({ ...buyForm, supplier: e.target.value })} /></label>
                  <button className="primary">ثبت درخواست خرید</button>
                </form>
                <div className="card table-wrap">
                  <table><thead><tr><th>کالا</th><th>تعداد</th><th>هزینه تخمینی</th><th>تأمین‌کننده</th><th>تاریخ</th><th>وضعیت</th></tr></thead>
                    <tbody>{buy.map(x => <tr key={x.id}><td>{x.title}</td><td>{x.qty}</td><td>{money(x.cost)}</td><td>{x.supplier || "—"}</td><td>{x.date}</td><td><select disabled={role !== "مدیر"} value={x.status} onChange={e => setBuy(old => old.map(y => y.id === x.id ? { ...y, status: e.target.value } : y))}><option>در انتظار تأیید</option><option>تأیید شد</option><option>خریداری شد</option><option>رد شد</option></select></td></tr>)}</tbody>
                  </table>
                </div>
              </>
            ) : <div className="card placeholder-panel">این بخش برای مدیر و مسئول خرید فعال است.</div>}
          </div>
        )}
        {page === "مدیریت دسترسی" && (
          <div className="page-section">
            {role === "مدیر" ? (
              <>
                <div className="section-heading">
                  <div><h2>مدیریت نقش‌ها و دسترسی‌ها</h2><p>لغو دسترسی بدون حذف عضو از فهرست</p></div>
                </div>
                <div className="card access-card">
                  <label className="check-row"><input type="checkbox" checked={financeForResidents} onChange={e => setFinanceForResidents(e.target.checked)} /> فعال‌سازی مشاهده امور مالی برای ساکنان</label>
                </div>
                <form className="card entry-form" onSubmit={addMember}>
                  <label>نام عضو هیئت‌مدیره<input required value={boardName} onChange={e => setBoardName(e.target.value)} placeholder="نام و نام خانوادگی" /></label>
                  <button className="primary">افزودن عضو و اعطای دسترسی</button>
                </form>
                <div className="card table-wrap">
                  <table><thead><tr><th>عضو</th><th>وضعیت دسترسی</th><th>عملیات</th></tr></thead>
                    <tbody>{board.map(x => <tr key={x.id}><td>{x.name}</td><td>{x.active ? "فعال" : "لغوشده"}</td><td><button className="text-button" onClick={() => setBoard(old => old.map(y => y.id === x.id ? { ...y, active: !y.active } : y))}>{x.active ? "لغو دسترسی" : "اعطای مجدد"}</button></td></tr>)}</tbody>
                  </table>
                </div>
                <p className="hint">مدیر و حسابدار همیشه به صفحه هیئت‌مدیره دسترسی نمایشی دارند.</p>
              </>
            ) : <div className="card placeholder-panel">فقط مدیر می‌تواند دسترسی‌ها را مدیریت کند.</div>}
          </div>
        )}
        {nav.slice(8).includes(page) && <OperationsHub page={page} role={role} />}
        {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="بستن">×</button></div>}
        <p className="demo-note">نسخه نمایشی است؛ احراز هویت، ذخیره امن فایل‌ها و داده‌ها، پیامک/ایمیل دعوت و اتصال واقعی درگاه پرداخت هنوز به بک‌اند نیاز دارند.</p>
      </section>
    </main>
  </div>;
}