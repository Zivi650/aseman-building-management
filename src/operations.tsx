import { useState, type FormEvent } from "react";

type Role = "مدیر" | "حسابدار" | "عضو هیئت‌مدیره" | "مسئول خرید" | "مسئول تأسیسات" | "مسئول فضای سبز" | "ساکن";
type UploadRecord = { id: number; title: string; category: string; author: string; files: string[]; date: string };
type ChecklistItem = { id: number; title: string; frequency: string; owner: string; done: boolean };
type PurchaseRequest = {id:number;title:string;qty:number;estimate:number;requester:string;detail:string;date:string;managerApproved:boolean;accountantApproved:boolean;funded:number;status:string;supplier:string;finalCost:number;documents:string[]};

const frequencies = ["روزانه", "هفتگی", "ماهانه", "فصلی"];
const initialTasks: ChecklistItem[] = [
  { id: 1, title: "بازدید ورودی، راهروها و روشنایی مشاعات", frequency: "روزانه", owner: "مدیر", done: false },
  { id: 2, title: "بررسی نظافت و وضعیت عمومی ساختمان", frequency: "روزانه", owner: "مدیر", done: false },
  { id: 3, title: "بازدید موتورخانه، پمپ و مخزن آب", frequency: "روزانه", owner: "مسئول تأسیسات", done: false },
  { id: 4, title: "کنترل آسانسور و ثبت موارد غیرعادی", frequency: "روزانه", owner: "مسئول تأسیسات", done: false },
  { id: 5, title: "بازبینی تجهیزات ایمنی و روشنایی اضطراری", frequency: "هفتگی", owner: "مسئول تأسیسات", done: false },
  { id: 6, title: "بررسی هزینه‌ها، اسناد و مطالبات شارژ", frequency: "هفتگی", owner: "مدیر", done: false },
  { id: 7, title: "بازدید تابلو برق و سرویس‌های دوره‌ای", frequency: "ماهانه", owner: "مسئول تأسیسات", done: false },
  { id: 8, title: "تهیه گزارش مالی و تطبیق اسناد", frequency: "ماهانه", owner: "مدیر", done: false },
  { id: 9, title: "بازبینی ایمنی ساختمان و برنامه تعمیرات پیشگیرانه", frequency: "فصلی", owner: "مدیر", done: false },
  { id: 10, title: "بازرسی کامل تأسیسات و ثبت نیازهای تعمیراتی", frequency: "فصلی", owner: "مسئول تأسیسات", done: false },
  { id: 11, title: "آبیاری، بررسی رطوبت خاک و سلامت گیاهان", frequency: "روزانه", owner: "مسئول فضای سبز", done: false },
  { id: 12, title: "هرس سبک، پاک‌سازی باغچه و کنترل آفات", frequency: "هفتگی", owner: "مسئول فضای سبز", done: false },
  { id: 13, title: "کوددهی و بررسی سیستم آبیاری", frequency: "ماهانه", owner: "مسئول فضای سبز", done: false },
  { id: 14, title: "بازبینی فصلی گیاهان و اصلاح برنامه کاشت", frequency: "فصلی", owner: "مسئول فضای سبز", done: false }
];

const today = () => new Date().toLocaleDateString("fa-IR");
const money = (amount: number) => `${amount.toLocaleString("fa-IR")} تومان`;
const canManageAccess = (role: Role) => role === "مدیر";
const filesOf = (list: FileList | null) => list ? Array.from(list).map(file => file.name) : [];

export default function OperationsHub({ page, role, onPurchaseComplete }: { page: string; role: Role; onPurchaseComplete?: (title:string, amount:number)=>void }) {
  const [members, setMembers] = useState([{ id: 1, name: "علی رضایی", unit: "۱", contact: "ali@example.com", role: "ساکن" as Role, receipt: true, gateway: false }]);
  const [memberForm, setMemberForm] = useState({ name: "", unit: "", contact: "", role: "ساکن" as Role });
  const [gatewayEnabled, setGatewayEnabled] = useState(false);
  const [gatewayName, setGatewayName] = useState("درگاه پرداخت منتخب ساختمان");
  const [merchantId, setMerchantId] = useState("");
  const [records, setRecords] = useState<UploadRecord[]>([]);
  const [uploadForm, setUploadForm] = useState({ title: "", category: "گزارش مشکل", detail: "" });
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState("همه");
  const [tasksForm,setTasksForm]=useState({title:"",frequency:"روزانه",owner:"مسئول تأسیسات"});
  const [purchaseRequests,setPurchaseRequests]=useState<PurchaseRequest[]>([]);
  const [purchaseForm,setPurchaseForm]=useState({title:"",qty:"1",estimate:"",detail:""});
  const [purchaseFiles,setPurchaseFiles]=useState<Record<number,string[]>>({});
  const [purchaseFinish,setPurchaseFinish]=useState<Record<number,{supplier:string;cost:string}>>({});
  const [purchaseNotice,setPurchaseNotice]=useState("");

  function addTask(e:FormEvent){e.preventDefault();if(role!=="مدیر"||!tasksForm.title.trim())return;setTasks(old=>[...old,{id:Date.now(),...tasksForm,done:false}]);setTasksForm({title:"",frequency:"روزانه",owner:"مسئول تأسیسات"});}
  function submitPurchase(e:FormEvent){e.preventDefault();const qty=Number(purchaseForm.qty),estimate=Number(purchaseForm.estimate);if(!purchaseForm.title.trim()||!Number.isInteger(qty)||qty<1||!Number.isFinite(estimate)||estimate<=0)return;const id=Date.now();setPurchaseRequests(old=>[{id,...purchaseForm,qty,estimate,requester:role,date:today(),managerApproved:role==="مدیر",accountantApproved:false,funded:0,status:"در انتظار تأیید مدیر و تأمین اعتبار حسابدار",supplier:"",finalCost:0,documents:[]},...old]);setPurchaseForm({title:"",qty:"1",estimate:"",detail:""});setPurchaseNotice("درخواست خرید برای بررسی مدیر و حسابدار ثبت شد.");}
  function approveManager(id:number){setPurchaseRequests(old=>old.map(x=>x.id===id?{...x,managerApproved:true,status:x.accountantApproved?"ارسال به کارتابل مسئول خرید":"در انتظار تأمین اعتبار حسابدار"}:x));}
  function fundPurchase(id:number,budget:number){if(!Number.isFinite(budget)||budget<=0)return;setPurchaseRequests(old=>old.map(x=>x.id===id?{...x,accountantApproved:true,funded:budget,status:x.managerApproved?"ارسال به کارتابل مسئول خرید":"در انتظار تأیید مدیر"}:x));}
  function completePurchase(id:number){const req=purchaseRequests.find(x=>x.id===id),finish=purchaseFinish[id],cost=Number(finish?.cost),docs=purchaseFiles[id]||[];if(!req||!finish?.supplier.trim()||!Number.isFinite(cost)||cost<=0||docs.length===0||cost>req.funded){setPurchaseNotice("نام فروشنده، مبلغ نهایی معتبر و سند خرید لازم است؛ مبلغ نباید از اعتبار مصوب بیشتر باشد.");return;}setPurchaseRequests(old=>old.map(x=>x.id===id?{...x,supplier:finish.supplier,finalCost:cost,documents:docs,status:"خرید تکمیل شد و هزینه ثبت گردید"}:x));onPurchaseComplete?.(req.title,cost);setPurchaseNotice("خرید تکمیل شد؛ سند به همان درخواست پیوست و هزینه به دفتر مالی ارسال شد.");}
  function addMember(e: FormEvent) {
    e.preventDefault();
    if (!memberForm.name.trim() || !memberForm.unit.trim() || !memberForm.contact.trim()) return;
    setMembers(old => [...old, { ...memberForm, id: Date.now(), receipt: false, gateway: false }]);
    setMemberForm({ name: "", unit: "", contact: "", role: "ساکن" });
  }
  function addUpload(e: FormEvent) {
    e.preventDefault();
    const names = filesOf(selectedFiles);
    if (!uploadForm.title.trim() || names.length === 0) return;
    setRecords(old => [{ id: Date.now(), title: uploadForm.title, category: uploadForm.category, author: role, files: names, date: today() }, ...old]);
    setUploadForm({ title: "", category: "گزارش مشکل", detail: "" });
    setSelectedFiles(null);
    const input = document.getElementById("operation-files") as HTMLInputElement | null;
    if (input) input.value = "";
  }

  if (page === "حساب کاربری و پرداخت") return <div className="page-section">
    {["مدیر", "حسابدار"].includes(role) ? <>
      <div className="section-heading"><div><h2>دعوت اعضا و تعیین دسترسی</h2><p>شناسه ورود می‌تواند ایمیل یا شماره تلفن همراه باشد.</p></div><span className="tag">مدیریت مدیر</span></div>
      {canManageAccess(role) && <form className="card entry-form" onSubmit={addMember}>
        <label>نام و نام خانوادگی<input required value={memberForm.name} onChange={e => setMemberForm({ ...memberForm, name: e.target.value })} /></label>
        <label>شماره واحد<input required value={memberForm.unit} onChange={e => setMemberForm({ ...memberForm, unit: e.target.value })} /></label>
        <label>ایمیل یا شماره موبایل<input required value={memberForm.contact} onChange={e => setMemberForm({ ...memberForm, contact: e.target.value })} placeholder="name@example.com یا 09..." /></label>
        <label>نقش<select value={memberForm.role} onChange={e => setMemberForm({ ...memberForm, role: e.target.value as Role })}>{(["ساکن", "عضو هیئت‌مدیره", "حسابدار", "مسئول خرید", "مسئول تأسیسات", "مسئول فضای سبز"] as Role[]).map(x => <option key={x}>{x}</option>)}</select></label>
        <button className="primary">افزودن عضو و آماده‌سازی دعوت</button>
      </form>}
      <div className="card table-wrap"><table><thead><tr><th>نام / واحد</th><th>شناسه ورود</th><th>نقش</th><th>اجازه بارگذاری فیش</th><th>اجازه پرداخت درگاه</th></tr></thead><tbody>
        {members.map(m => <tr key={m.id}><td>{m.name} / {m.unit}</td><td>{m.contact}</td><td>{m.role}</td><td><input aria-label="اجازه بارگذاری فیش" type="checkbox" checked={m.receipt} onChange={e => setMembers(old => old.map(x => x.id === m.id ? { ...x, receipt: e.target.checked } : x))} /></td><td><input aria-label="اجازه پرداخت درگاه" type="checkbox" checked={m.gateway} disabled={!gatewayEnabled} onChange={e => setMembers(old => old.map(x => x.id === m.id ? { ...x, gateway: e.target.checked } : x))} /></td></tr>)}
      </tbody></table></div>
      <div className="section-heading spaced"><div><h2>تنظیمات درگاه پرداخت</h2><p>حسابدار/مدیر دسترسی پرداخت را برای هر ساکن جداگانه فعال می‌کند.</p></div></div>
      <div className="card access-card">
        <label className="check-row"><input type="checkbox" checked={gatewayEnabled} onChange={e => setGatewayEnabled(e.target.checked)} /> فعال‌سازی امکان پرداخت آنلاین برای ساختمان</label>
        <div className="entry-form">
          <label>نام شرکت / درگاه<input value={gatewayName} onChange={e => setGatewayName(e.target.value)} /></label>
          <label>شناسه پذیرنده (Merchant ID)<input value={merchantId} onChange={e => setMerchantId(e.target.value)} placeholder="پس از عقد قرارداد وارد شود" /></label>
        </div>
        <p className="hint">اتصال واقعی به درگاه نیازمند انتخاب شرکت پرداخت، قرارداد، بک‌اند امن و نگهداری کلیدها در Secretهای سرور است. اطلاعات محرمانه کارت یا کلید درگاه را در این نسخه وارد نکنید. پرداخت فعلاً شبیه‌سازی نشده و تراکنش واقعی انجام نمی‌شود.</p>
      </div>
    </> : <div className="card placeholder-panel">فقط مدیر یا حسابدار می‌توانند تنظیمات پرداخت و مجوزها را مدیریت کنند.</div>}
  </div>;

  if (page === "درخواست‌ها و گزارش‌ها") return <div className="page-section">
    <div className="section-heading"><div><h2>گزارش، مشکل و مستندات تصویری</h2><p>ثبت نقاط ضعف و قوت ساختمان و بارگذاری عکس اقدامات</p></div><span className="tag">{records.length} مورد ثبت‌شده</span></div>
    <form className="card entry-form" onSubmit={addUpload}>
      <label>عنوان گزارش<input required value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="مثلاً نشتی سقف پارکینگ" /></label>
      <label>نوع گزارش<select value={uploadForm.category} onChange={e => setUploadForm({ ...uploadForm, category: e.target.value })}>{(role === "ساکن" ? ["گزارش مشکل", "نقطه قوت / پیشنهاد", "رسید پرداخت ساکن"] : role === "مسئول تأسیسات" ? ["عکس اقدام انجام‌شده تأسیسات", "گزارش مشکل"] : role === "حسابدار" ? ["رسید پرداخت ساکن", "سند حسابداری"] : role === "مسئول خرید" ? ["فاکتور / سند خرید"] : role === "مسئول فضای سبز" ? ["گزارش فضای سبز"] : ["گزارش مشکل", "نقطه قوت / پیشنهاد", "عکس اقدام انجام‌شده تأسیسات", "رسید پرداخت ساکن", "سند حسابداری", "فاکتور / سند خرید", "گزارش فضای سبز"]).map(x => <option key={x}>{x}</option>)}</select></label>
      <label className="wide-field">توضیحات<input value={uploadForm.detail} onChange={e => setUploadForm({ ...uploadForm, detail: e.target.value })} placeholder="محل، شرح مشکل یا اقدام انجام‌شده" /></label>
      <label className="wide-field">انتخاب عکس یا سند<input id="operation-files" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" onChange={e => setSelectedFiles(e.target.files)} required /></label>
      <button className="primary">ثبت گزارش و فایل‌ها</button>
    </form>
    <p className="hint">دسترسی ثبت: ساکن برای گزارش مشکل/نقطه قوت و فیش؛ مسئول تأسیسات برای عکس قبل و بعد اقدامات؛ حسابدار برای اسناد مالی؛ مسئول خرید برای فاکتور و اسناد خرید. فایل‌ها در این نمونه فقط نامشان در نشست مرورگر ثبت می‌شود و هنوز روی سرور بارگذاری نمی‌شوند.</p>
    <div className="card list-card">{records.length ? records.map(r => <article className="resolution-item" key={r.id}><div className="resolution-date">{r.date} · {r.author} · {r.category}</div><h3>{r.title}</h3><p>{r.files.join("، ")}</p></article>) : <p className="empty-state">هنوز گزارشی در این نشست ثبت نشده است.</p>}</div>
  </div>;

  if (page === "اسناد و مدارک") return <div className="page-section">
    {["مدیر", "حسابدار", "مسئول خرید"].includes(role) ? <>
      <div className="section-heading"><div><h2>بایگانی اسناد ساختمان</h2><p>بارگذاری فاکتورها، رسیدها، قراردادها و مدارک مالی و خرید</p></div></div>
      <form className="card entry-form" onSubmit={addUpload}>
        <label>عنوان سند<input required value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} /></label>
        <label>دسته سند<select value={uploadForm.category} onChange={e => setUploadForm({ ...uploadForm, category: e.target.value })}><option>سند حسابداری</option><option>فاکتور / سند خرید</option><option>رسید پرداخت</option><option>قرارداد</option><option>سایر مدارک</option></select></label>
        <label className="wide-field">فایل سند<input id="operation-files" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onChange={e => setSelectedFiles(e.target.files)} required /></label>
        <button className="primary">ثبت سند در فهرست</button>
      </form>
      <div className="card list-card">{records.filter(r => ["سند حسابداری", "فاکتور / سند خرید", "رسید پرداخت", "قرارداد", "سایر مدارک"].includes(r.category)).map(r => <article className="resolution-item" key={r.id}><div className="resolution-date">{r.date} · {r.author}</div><h3>{r.title}</h3><p>{r.files.join("، ")}</p></article>)}</div>
    </> : <div className="card placeholder-panel">این بخش برای مدیر، حسابدار و مسئول خرید فعال است.</div>}
  </div>;

  if (page === "چک‌لیست‌ها") return <div className="page-section">{["مدیر", "مسئول تأسیسات", "مسئول فضای سبز"].includes(role) ? <>
    <div className="section-heading"><div><h2>چک‌لیست وظایف دوره‌ای</h2><p>وظایف مدیر، مسئول تأسیسات و مسئول فضای سبز</p></div><span className="tag">{tasks.filter(t => t.done).length} از {tasks.length} انجام‌شده</span></div>
    {role==="مدیر"&&<form className="card entry-form" onSubmit={addTask}><label>عنوان وظیفه جدید<input required value={tasksForm.title} onChange={e=>setTasksForm({...tasksForm,title:e.target.value})}/></label><label>تناوب<select value={tasksForm.frequency} onChange={e=>setTasksForm({...tasksForm,frequency:e.target.value})}>{frequencies.map(f=><option key={f}>{f}</option>)}</select></label><label>مسئول انجام<select value={tasksForm.owner} onChange={e=>setTasksForm({...tasksForm,owner:e.target.value})}>{(["مدیر","مسئول تأسیسات","مسئول فضای سبز"] as const).map(x=><option key={x}>{x}</option>)}</select></label><button className="primary">افزودن وظیفه به چک‌لیست</button></form>}
    <div className="card access-card"><label>نمایش دوره<select value={filter} onChange={e => setFilter(e.target.value)}><option>همه</option>{frequencies.map(f => <option key={f}>{f}</option>)}</select></label></div>
    {frequencies.filter(f => filter === "همه" || filter === f).map(f => <div className="card checklist-group" key={f}><h3>{f}</h3>{tasks.filter(t => t.frequency === f && (role === "مدیر" || t.owner === role)).map(t => <label className="checklist-row" key={t.id}><input type="checkbox" checked={t.done} onChange={e => setTasks(old => old.map(x => x.id === t.id ? { ...x, done: e.target.checked } : x))} /><span>{t.title}<small>{t.owner}</small></span><b>{t.done ? "انجام شد" : "باقی‌مانده"}</b></label>)}</div>)}
    <p className="hint">این فهرست نمونه اولیه است؛ در نسخه نهایی باید وظایف بر اساس تقویم ساختمان تکرار شوند، مسئول انجام/تأیید مشخص باشد و زمان، عکس و سابقه انجام هر کار ثبت شود.</p>
    </> : <div className="card placeholder-panel">این بخش برای مدیر، مسئول تأسیسات و مسئول فضای سبز فعال است.</div>}</div>;


  if(page==="درخواست خرید") return <div className="page-section">
    <div className="section-heading"><div><h2>گردش کار درخواست خرید</h2><p>ثبت نیاز، تأیید مدیر، تأمین اعتبار حسابدار، خرید و ثبت سند و هزینه</p></div><span className="tag">{purchaseRequests.length} درخواست</span></div>
    {["مدیر","مسئول تأسیسات","مسئول فضای سبز"].includes(role)&&<form className="card entry-form" onSubmit={submitPurchase}>
      <label>شرح کالا یا خدمت<input required value={purchaseForm.title} onChange={e=>setPurchaseForm({...purchaseForm,title:e.target.value})}/></label><label>تعداد<input type="number" min="1" step="1" required value={purchaseForm.qty} onChange={e=>setPurchaseForm({...purchaseForm,qty:e.target.value})}/></label><label>برآورد هزینه (تومان)<input type="number" min="1" required value={purchaseForm.estimate} onChange={e=>setPurchaseForm({...purchaseForm,estimate:e.target.value})}/></label><label>توضیحات<input value={purchaseForm.detail} onChange={e=>setPurchaseForm({...purchaseForm,detail:e.target.value})}/></label><button className="primary">ارسال درخواست به مدیر و حسابدار</button>
    </form>}
    {purchaseNotice&&<p className="hint" role="status">{purchaseNotice}</p>}
    <div className="card table-wrap"><table><thead><tr><th>درخواست / درخواست‌کننده</th><th>تعداد و برآورد</th><th>تأیید مدیر</th><th>تأمین اعتبار حسابدار</th><th>اقدام / اسناد خرید</th><th>وضعیت</th></tr></thead><tbody>
    {purchaseRequests.map(x=><tr key={x.id}><td><b>{x.title}</b><br/>{x.requester} · {x.date}<br/>{x.detail}</td><td>{x.qty} · {money(x.estimate)}</td>
    <td>{x.managerApproved?"تأیید شد":role==="مدیر"?<button className="text-button" onClick={()=>approveManager(x.id)}>تأیید مدیر</button>:"در انتظار"}</td>
    <td>{x.accountantApproved?money(x.funded):role==="حسابدار"?<><input aria-label="مبلغ اعتبار مصوب" type="number" min="1" defaultValue={x.estimate} id={"fund-"+x.id}/><button className="text-button" onClick={()=>{const el=document.getElementById("fund-"+x.id) as HTMLInputElement|null;fundPurchase(x.id,Number(el?.value));}}>تأمین اعتبار</button></>:"در انتظار"}</td>
    <td>{x.managerApproved&&x.accountantApproved&&x.status!=="خرید تکمیل شد و هزینه ثبت گردید"&&role==="مسئول خرید"?<div><input placeholder="نام فروشنده" value={purchaseFinish[x.id]?.supplier||""} onChange={e=>setPurchaseFinish(old=>({...old,[x.id]:{supplier:e.target.value,cost:old[x.id]?.cost||""}}))}/><input type="number" min="1" placeholder="مبلغ نهایی" value={purchaseFinish[x.id]?.cost||""} onChange={e=>setPurchaseFinish(old=>({...old,[x.id]:{supplier:old[x.id]?.supplier||"",cost:e.target.value}}))}/><input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onChange={e=>setPurchaseFiles(old=>({...old,[x.id]:filesOf(e.target.files)}))}/><button className="text-button" onClick={()=>completePurchase(x.id)}>ثبت اتمام خرید</button></div>:x.documents.length?x.documents.join("، "):x.managerApproved&&x.accountantApproved?"در کارتابل مسئول خرید":"پس از دو تأیید"}</td>
    <td>{x.status}{x.status==="خرید تکمیل شد و هزینه ثبت گردید"&&<><br/>فروشنده: {x.supplier}<br/>هزینه نهایی: {money(x.finalCost)}</>}</td></tr>)}</tbody></table></div>
    <p className="hint">پس از تأیید مدیر و تأمین اعتبار حسابدار، درخواست به کارتابل مسئول خرید می‌رسد. مسئول خرید فاکتور را در همان ردیف پیوست می‌کند؛ با اتمام خرید، هزینه نهایی به دفتر مالی ارسال می‌شود. در نسخه نمایشی فایل فقط با نام ثبت می‌شود و داده‌ها پایدار نیستند؛ اعلان و ذخیره امن واقعی نیازمند بک‌اند است.</p>
  </div>;

  if (page === "فضای سبز") return <div className="page-section">
    {["مدیر", "مسئول فضای سبز"].includes(role) ? <>
      <div className="section-heading"><div><h2>مدیریت فضای سبز</h2><p>برنامه نگهداری باغچه‌ها، گلدان‌ها و سیستم آبیاری</p></div><span className="tag">چک‌لیست دوره‌ای</span></div>
      <div className="stats"><article className="stat card"><span>وظایف فضای سبز</span><strong>{tasks.filter(t => t.owner === "مسئول فضای سبز").length}</strong><small>در چهار بازه زمانی</small></article><article className="stat card"><span>انجام‌شده</span><strong>{tasks.filter(t => t.owner === "مسئول فضای سبز" && t.done).length}</strong><small>در این نشست</small></article><article className="stat card"><span>ثبت مستند تصویری</span><strong>{records.filter(r => r.category === "گزارش فضای سبز").length}</strong><small>گزارش‌های این نشست</small></article></div>
      <div className="card checklist-group">{tasks.filter(t => t.owner === "مسئول فضای سبز").map(t => <label className="checklist-row" key={t.id}><input type="checkbox" checked={t.done} onChange={e => setTasks(old => old.map(x => x.id === t.id ? { ...x, done: e.target.checked } : x))} /><span>{t.title}<small>{t.frequency}</small></span><b>{t.done ? "انجام شد" : "باقی‌مانده"}</b></label>)}</div>
      <form className="card entry-form" onSubmit={addUpload}>
        <label>گزارش فعالیت / مشکل<input required value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="مثلاً تعویض قطره‌چکان‌ها" /></label>
        <label>نوع گزارش<select value={uploadForm.category} onChange={e => setUploadForm({ ...uploadForm, category: e.target.value })}><option>گزارش فضای سبز</option><option>نقطه قوت / پیشنهاد</option></select></label>
        <label className="wide-field">عکس‌ها<input id="operation-files" type="file" accept="image/*" multiple onChange={e => setSelectedFiles(e.target.files)} required /></label>
        <button className="primary">ثبت گزارش فضای سبز</button>
      </form>
    </> : <div className="card placeholder-panel">این بخش برای مدیر و مسئول فضای سبز فعال است.</div>}
  </div>;

  return null;
}
