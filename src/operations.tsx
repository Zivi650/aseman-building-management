import { useEffect, useState, type FormEvent } from "react";

type Role = "مدیر" | "حسابدار" | "عضو هیئت‌مدیره" | "مسئول خرید" | "مسئول تأسیسات" | "مسئول فضای سبز" | "سرایدار" | "نگهبان" | "ساکن";
type UploadRecord = { id: number; title: string; category: string; author: string; files: string[]; date: string };
type ChecklistItem = { id: number; title: string; frequency: string; owner: string; done: boolean };
type InboxMessage = {id:number;to:string;from:string;subject:string;body:string;date:string;read:boolean};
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

export default function OperationsHub({ page, role, accountBalances, onPurchaseComplete, onUnreadChange }: { page: string; role: Role; accountBalances: Record<"جاری"|"عمرانی"|"فوق‌العاده",number>; onPurchaseComplete?: (title:string, amount:number)=>void; onUnreadChange?: (count:number)=>void }) {
  const [members, setMembers] = useState([{ id: 1, name: "علی رضایی", unit: "۱", contact: "ali@example.com", role: "ساکن" as Role, receipt: true, gateway: false }]);
  const [memberForm, setMemberForm] = useState({ name: "", unit: "", contact: "", role: "ساکن" as Role });
  const [gatewayEnabled, setGatewayEnabled] = useState(false);
  const [gatewayName, setGatewayName] = useState("درگاه پرداخت منتخب ساختمان");
  const [merchantId, setMerchantId] = useState("");
  const [records, setRecords] = useState<UploadRecord[]>([]);
  const [uploadForm, setUploadForm] = useState({ title: "", category: "گزارش مشکل", detail: "" });
  const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
  const [tasks, setTasks] = useState<ChecklistItem[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-checklist-tasks-v1")||"")||initialTasks;}catch{return initialTasks;}});
  useEffect(()=>{try{localStorage.setItem("aseman-checklist-tasks-v1",JSON.stringify(tasks));}catch{}},[tasks]);
  const [filter, setFilter] = useState("همه");
  const [tasksForm,setTasksForm]=useState({title:"",frequency:"روزانه",owner:"مسئول تأسیسات"});
  const [purchaseRequests,setPurchaseRequests]=useState<PurchaseRequest[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman_purchase_requests_v1")||"[]") as PurchaseRequest[];}catch{return [];}});
  const [messages,setMessages]=useState<InboxMessage[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman_inbox_v1")||"[]") as InboxMessage[];}catch{return [];}});
  const [purchaseForm,setPurchaseForm]=useState({title:"",qty:"1",estimate:"",detail:""});
  const [purchaseFiles,setPurchaseFiles]=useState<Record<number,string[]>>({});
  const [purchaseFinish,setPurchaseFinish]=useState<Record<number,{supplier:string;cost:string}>>({});
  const [purchaseNotice,setPurchaseNotice]=useState("");
  const [staffTasks,setStaffTasks]=useState<any[]>(()=>{const defaults=[["روزانه","سرایدار","نظافت ورودی، لابی، راهروها و پاگردها"],["روزانه","سرایدار","جمع‌آوری و انتقال زباله به محل تعیین‌شده"],["روزانه","سرایدار","نظافت آسانسور و دستگیره‌ها"],["روزانه","سرایدار","بررسی روشنایی و گزارش لامپ سوخته"],["روزانه","سرایدار","نظافت پارکینگ و محوطه"],["هفتگی","سرایدار","شست‌وشوی راه‌پله و پاگردها"],["هفتگی","سرایدار","نظافت نرده‌ها و قرنیزها"],["ماهانه","سرایدار","بازبینی ابزار و مواد نظافت و اعلام کسری"],["روزانه","نگهبان","کنترل ورود و خروج و ثبت موارد غیرعادی"],["روزانه","نگهبان","پایش ورودی و درب پارکینگ"],["روزانه","نگهبان","ثبت تردد پیمانکاران و مراجعه‌کنندگان طبق دستور مدیر"],["روزانه","نگهبان","تحویل و ثبت بسته‌ها و امانات طبق رویه ساختمان"],["روزانه","نگهبان","گشت‌زنی محوطه و پارکینگ طبق برنامه"],["روزانه","نگهبان","گزارش فوری موارد مشکوک یا خطر به مدیر"],["روزانه","نگهبان","بررسی ظاهری دوربین‌ها و اعلام خرابی"],["هفتگی","نگهبان","آزمایش ارتباط داخلی و گزارش خرابی"],["هفتگی","نگهبان","مرور شماره‌های ضروری و دستورالعمل اضطراری"],["ماهانه","نگهبان","تحویل گزارش خلاصه وقایع به مدیر"]];try{return JSON.parse(localStorage.getItem("aseman_staff_tasks_v1")||"").length?JSON.parse(localStorage.getItem("aseman_staff_tasks_v1")||""):defaults.map((x,i)=>({id:i+1,frequency:x[0],owner:x[1],title:x[2],done:false}));}catch{return defaults.map((x,i)=>({id:i+1,frequency:x[0],owner:x[1],title:x[2],done:false}));}});
  const [staffRequests,setStaffRequests]=useState<any[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman_staff_requests_v1")||"[]");}catch{return [];}});
  const [staffTaskForm,setStaffTaskForm]=useState({owner:"سرایدار",frequency:"روزانه",title:""});
  const [staffRequestForm,setStaffRequestForm]=useState({title:"",detail:""});
  const [staffMessageForm,setStaffMessageForm]=useState({to:"سرایدار",subject:"",body:""});
  useEffect(()=>{localStorage.setItem("aseman_purchase_requests_v1",JSON.stringify(purchaseRequests));},[purchaseRequests]);
  useEffect(()=>{localStorage.setItem("aseman_staff_tasks_v1",JSON.stringify(staffTasks));},[staffTasks]);
  useEffect(()=>{localStorage.setItem("aseman_staff_requests_v1",JSON.stringify(staffRequests));},[staffRequests]);
  useEffect(()=>{localStorage.setItem("aseman_inbox_v1",JSON.stringify(messages));const unread=messages.filter(m=>m.to===role&&!m.read).length;onUnreadChange?.(unread);},[messages,role,onUnreadChange]);
  function sendMessage(to:string,subject:string,body:string,from=role){setMessages(old=>[{id:Date.now()+Math.floor(Math.random()*1000),to,from,subject,body,date:today(),read:false},...old]);}

  function addTask(e:FormEvent){e.preventDefault();if(role!=="مدیر"||!tasksForm.title.trim())return;setTasks(old=>[...old,{id:Date.now(),...tasksForm,done:false}]);setTasksForm({title:"",frequency:"روزانه",owner:"مسئول تأسیسات"});}
  function submitStaffRequest(e:FormEvent){e.preventDefault();if(!staffRequestForm.title.trim())return;setStaffRequests(old=>[{id:Date.now(),from:role,title:staffRequestForm.title.trim(),detail:staffRequestForm.detail,date:today(),status:"در انتظار بررسی مدیر"},...old]);sendMessage("مدیر","درخواست "+role+" · "+staffRequestForm.title,staffRequestForm.detail||"درخواست جدید ثبت شده است.");setStaffRequestForm({title:"",detail:""});}
  function submitPurchase(e:FormEvent){e.preventDefault();const qty=Number(purchaseForm.qty),estimate=Number(purchaseForm.estimate);if(!purchaseForm.title.trim()||!Number.isInteger(qty)||qty<1||!Number.isFinite(estimate)||estimate<=0)return;const id=Date.now();setPurchaseRequests(old=>[{id,...purchaseForm,qty,estimate,requester:role,date:today(),managerApproved:role==="مدیر",accountantApproved:false,funded:0,status:"در انتظار تأیید مدیر و تأمین اعتبار حسابدار",supplier:"",finalCost:0,documents:[]},...old]);sendMessage("مدیر","درخواست جدید از "+role,purchaseForm.title+" · تعداد: "+qty+" · برآورد: "+money(estimate));sendMessage("حسابدار","درخواست جدید برای بررسی اعتبار",purchaseForm.title+" · درخواست‌کننده: "+role+" · برآورد: "+money(estimate));setPurchaseForm({title:"",qty:"1",estimate:"",detail:""});setPurchaseNotice("درخواست خرید برای بررسی مدیر و حسابدار ثبت شد.");}
  function approveManager(id:number){const req=purchaseRequests.find(x=>x.id===id);setPurchaseRequests(old=>old.map(x=>x.id===id?{...x,managerApproved:true,status:x.accountantApproved?"ارسال به کارتابل مسئول خرید":"در انتظار تأمین اعتبار حسابدار"}:x));if(req){sendMessage(req.requester,"درخواست شما تأیید مدیر شد",req.title+"؛ "+(req.accountantApproved?"در انتظار اقدام مسئول خرید است.":"در انتظار تأمین اعتبار حسابدار است."));if(req.accountantApproved)sendMessage("مسئول خرید","درخواست آماده خرید",req.title+" پس از تأیید مدیر و حسابدار آماده اقدام است.");}}
  function fundPurchase(id:number,budget:number){if(!Number.isFinite(budget)||budget<=0)return;const req=purchaseRequests.find(x=>x.id===id);setPurchaseRequests(old=>old.map(x=>x.id===id?{...x,accountantApproved:true,funded:budget,status:x.managerApproved?"ارسال به کارتابل مسئول خرید":"در انتظار تأیید مدیر"}:x));if(req){sendMessage(req.requester,"اعتبار درخواست شما ثبت شد",req.title+" · اعتبار مصوب: "+money(budget));if(req.managerApproved)sendMessage("مسئول خرید","درخواست آماده خرید",req.title+" · اعتبار مصوب: "+money(budget));}}
  function completePurchase(id:number){const req=purchaseRequests.find(x=>x.id===id),finish=purchaseFinish[id],cost=Number(finish?.cost),docs=purchaseFiles[id]||[];if(!req||!finish?.supplier.trim()||!Number.isFinite(cost)||cost<=0||docs.length===0||cost>req.funded){setPurchaseNotice("نام فروشنده، مبلغ نهایی معتبر و سند خرید لازم است؛ مبلغ نباید از اعتبار مصوب بیشتر باشد.");return;}setPurchaseRequests(old=>old.map(x=>x.id===id?{...x,supplier:finish.supplier,finalCost:cost,documents:docs,status:"خرید تکمیل شد و هزینه ثبت گردید"}:x));onPurchaseComplete?.(req.title,cost);sendMessage("مدیر","خرید تکمیل شد",req.title+" · مبلغ نهایی: "+money(cost));sendMessage("حسابدار","خرید تکمیل شد؛ هزینه ثبت شد",req.title+" · مبلغ نهایی: "+money(cost));sendMessage(req.requester,"درخواست خرید تکمیل شد",req.title+" · مبلغ نهایی: "+money(cost));setPurchaseNotice("خرید تکمیل شد؛ سند به همان درخواست پیوست و هزینه به دفتر مالی ارسال شد.");}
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

  if (page === "صندوق پیام‌ها") return <div className="page-section">
    <div className="section-heading"><div><h2>صندوق پیام‌های شما</h2><p>درخواست‌ها، تأییدها و اطلاع‌رسانی‌های مربوط به نقش فعلی</p></div><span className="tag">{messages.filter(m=>m.to===role&&!m.read).length.toLocaleString("fa-IR")} پیام خوانده‌نشده</span></div>
    <div className="card list-card">{messages.filter(m=>m.to===role||m.to==="همه").length?messages.filter(m=>m.to===role||m.to==="همه").map(m=><article className="resolution-item" key={m.id}><div className="resolution-date">{m.date} · فرستنده: {m.from} · {m.read?"خوانده‌شده":"جدید"}</div><h3>{m.subject}</h3><p>{m.body}</p>{!m.read&&<button className="text-button" onClick={()=>setMessages(old=>old.map(x=>x.id===m.id?{...x,read:true}:x))}>علامت‌گذاری به‌عنوان خوانده‌شده</button>}</article>):<p className="empty-state">هنوز پیامی برای این نقش ثبت نشده است.</p>}</div>
    <p className="hint">این نسخه نمایشی پیام‌ها را در حافظه مرورگر همین دستگاه نگه می‌دارد. برای اینکه مدیر و مسئول تأسیسات از دستگاه‌ها و حساب‌های جداگانه پیام واقعی دریافت کنند، باید صندوق پیام به پایگاه‌داده و سامانه ورود امن متصل شود.</p>
  </div>;

  if (page === "حساب کاربری و پرداخت") return <div className="page-section">
    {["مدیر", "حسابدار"].includes(role) ? <>
      <div className="section-heading"><div><h2>دعوت اعضا و تعیین دسترسی</h2><p>شناسه ورود می‌تواند ایمیل یا شماره تلفن همراه باشد.</p></div><span className="tag">مدیریت مدیر</span></div>
      {canManageAccess(role) && <form className="card entry-form" onSubmit={addMember}>
        <label>نام و نام خانوادگی<input required value={memberForm.name} onChange={e => setMemberForm({ ...memberForm, name: e.target.value })} /></label>
        <label>شماره واحد<input required value={memberForm.unit} onChange={e => setMemberForm({ ...memberForm, unit: e.target.value })} /></label>
        <label>ایمیل یا شماره موبایل<input required value={memberForm.contact} onChange={e => setMemberForm({ ...memberForm, contact: e.target.value })} placeholder="name@example.com یا 09..." /></label>
        <label>نقش<select value={memberForm.role} onChange={e => setMemberForm({ ...memberForm, role: e.target.value as Role })}>{(["ساکن", "عضو هیئت‌مدیره", "حسابدار", "مسئول خرید", "مسئول تأسیسات", "مسئول فضای سبز", "سرایدار", "نگهبان"] as Role[]).map(x => <option key={x}>{x}</option>)}</select></label>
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
    <div className="checklist-accordion-list">{frequencies.filter(f => filter === "همه" || filter === f).map(f => {const visibleTasks=tasks.filter(t => t.frequency === f && (role === "مدیر" || t.owner === role));if(!visibleTasks.length)return null;return <details className="card checklist-accordion" key={f}><summary><span>{f}</span><small>{visibleTasks.filter(t=>t.done).length} از {visibleTasks.length} انجام‌شده</small></summary><div className="checklist-accordion-body">{visibleTasks.map(t=><details className="checklist-task-accordion" key={t.id}><summary><span>{t.title}</span><b className={t.done?"task-done":"task-pending"}>{t.done?"انجام شد":"باقی‌مانده"}</b></summary><div className="checklist-task-detail"><small>مسئول: {t.owner} · تناوب: {t.frequency}</small><label className="checklist-row"><input type="checkbox" checked={t.done} onChange={e=>setTasks(old=>old.map(x=>x.id===t.id?{...x,done:e.target.checked}:x))}/><span>وضعیت انجام وظیفه</span><b>{t.done?"تکمیل‌شده":"برای انجام"}</b></label>{role==="مدیر"&&<button type="button" className="text-button" onClick={()=>{if(window.confirm("این وظیفه از چک‌لیست حذف شود؟"))setTasks(old=>old.filter(x=>x.id!==t.id));}}>حذف این وظیفه</button>}</div></details>)}</div></details>;})}</div>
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
    <p className="hint">پس از تأیید مدیر و تأمین اعتبار حسابدار، درخواست به کارتابل مسئول خرید می‌رسد. مسئول خرید فاکتور را در همان ردیف پیوست می‌کند؛ با اتمام خرید، هزینه نهایی به دفتر مالی ارسال می‌شود. در نسخه نمایشی درخواست‌ها و پیام‌ها در حافظه مرورگر همین دستگاه ذخیره می‌شوند؛ فایل‌ها فقط با نام ثبت می‌شوند. برای ارتباط واقعی میان دستگاه‌ها و کاربران، بک‌اند امن لازم است.</p>
  </div>;

  if (page === "فضای سبز") return <div className="page-section">
    {["مدیر", "مسئول فضای سبز"].includes(role) ? <>
      <div className="section-heading"><div><h2>مدیریت فضای سبز</h2><p>برنامه نگهداری باغچه‌ها، گلدان‌ها و سیستم آبیاری</p></div><span className="tag">چک‌لیست دوره‌ای</span></div>
      <div className="stats"><article className="stat card"><span>وظایف فضای سبز</span><strong>{tasks.filter(t => t.owner === "مسئول فضای سبز").length}</strong><small>در چهار بازه زمانی</small></article><article className="stat card"><span>انجام‌شده</span><strong>{tasks.filter(t => t.owner === "مسئول فضای سبز" && t.done).length}</strong><small>در این نشست</small></article><article className="stat card"><span>ثبت مستند تصویری</span><strong>{records.filter(r => r.category === "گزارش فضای سبز").length}</strong><small>در این نشست</small></article></div>
<div className="section-heading spaced"><div><h2>درخواست خرید لوازم و خدمات فضای سبز</h2><p>درخواست برای تأیید مدیر و تأمین اعتبار حسابدار ارسال می‌شود.</p></div><span className="tag">{purchaseRequests.filter(x=>x.requester==="مسئول فضای سبز").length} درخواست ثبت‌شده</span></div>
      <form className="card entry-form" onSubmit={submitPurchase}>
        <label>شرح کالا یا خدمت<input required value={purchaseForm.title} onChange={e=>setPurchaseForm({...purchaseForm,title:e.target.value})} placeholder="مثلاً خاک، کود، گلدان یا تعمیر سیستم آبیاری"/></label>
        <label>تعداد<input type="number" min="1" step="1" required value={purchaseForm.qty} onChange={e=>setPurchaseForm({...purchaseForm,qty:e.target.value})}/></label>
        <label>برآورد هزینه (تومان)<input type="number" min="1" required value={purchaseForm.estimate} onChange={e=>setPurchaseForm({...purchaseForm,estimate:e.target.value})}/></label>
        <label>توضیحات<input value={purchaseForm.detail} onChange={e=>setPurchaseForm({...purchaseForm,detail:e.target.value})} placeholder="دلیل نیاز یا محل مصرف"/></label>
        <button className="primary">ارسال درخواست خرید به مدیر و حسابدار</button>
      </form>
      {purchaseNotice&&<p className="hint" role="status">{purchaseNotice}</p>}
      <div className="section-heading spaced"><div><h2>چک‌لیست نگهداری فضای سبز</h2><p>ابتدا فقط عنوان وظایف دیده می‌شود؛ برای مشاهده جزئیات و ثبت انجام، عنوان را باز کنید.</p></div></div>
      <div className="checklist-accordion-list">{frequencies.map(f=>{const list=tasks.filter(t=>t.owner==="مسئول فضای سبز"&&t.frequency===f);if(!list.length)return null;return <details className="card checklist-accordion" key={f}><summary><span>{f}</span><small>{list.filter(t=>t.done).length} از {list.length} انجام‌شده</small></summary><div className="checklist-accordion-body">{list.map(t=><details className="checklist-task-accordion" key={t.id}><summary><span>{t.title}</span><b className={t.done?"task-done":"task-pending"}>{t.done?"انجام شد":"باقی‌مانده"}</b></summary><div className="checklist-task-detail"><small>تناوب: {t.frequency}</small><label className="checklist-row"><input type="checkbox" checked={t.done} onChange={e=>setTasks(old=>old.map(x=>x.id===t.id?{...x,done:e.target.checked}:x))}/><span>وضعیت انجام وظیفه</span><b>{t.done?"تکمیل‌شده":"برای انجام"}</b></label></div></details>)}</div></details>;})}</div>
      <form className="card entry-form" onSubmit={addUpload}>
        <label>گزارش فعالیت / مشکل<input required value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="مثلاً تعویض قطره‌چکان‌ها" /></label>
        <label>نوع گزارش<select value={uploadForm.category} onChange={e => setUploadForm({ ...uploadForm, category: e.target.value })}><option>گزارش فضای سبز</option><option>نقطه قوت / پیشنهاد</option></select></label>
        <label className="wide-field">عکس‌ها<input id="operation-files" type="file" accept="image/*" multiple onChange={e => setSelectedFiles(e.target.files)} required /></label>
        <button className="primary">ثبت گزارش فضای سبز</button>
      </form>
    </> : <div className="card placeholder-panel">این بخش برای مدیر و مسئول فضای سبز فعال است.</div>}
  </div>;


  if(page==="سرایداری و نگهبانی") return <div className="page-section">
    {role==="مدیر" ? <>
      <div className="section-heading"><div><h2>کارتابل سرایداری و نگهبانی</h2><p>تعریف وظایف، نظارت، دریافت درخواست و پیام مستقیم</p></div><span className="tag">{staffRequests.filter(x=>x.status==="در انتظار بررسی مدیر").length} درخواست جدید</span></div>
      <form className="card entry-form" onSubmit={e=>{e.preventDefault();if(!staffMessageForm.subject.trim()||!staffMessageForm.body.trim())return;sendMessage(staffMessageForm.to,staffMessageForm.subject,staffMessageForm.body);setStaffMessageForm({...staffMessageForm,subject:"",body:""});}}>
        <label>گیرنده<select value={staffMessageForm.to} onChange={e=>setStaffMessageForm({...staffMessageForm,to:e.target.value})}><option>سرایدار</option><option>نگهبان</option></select></label>
        <label>موضوع پیام<input required value={staffMessageForm.subject} onChange={e=>setStaffMessageForm({...staffMessageForm,subject:e.target.value})}/></label>
        <label className="wide-field">متن پیام<textarea required rows={3} value={staffMessageForm.body} onChange={e=>setStaffMessageForm({...staffMessageForm,body:e.target.value})}/></label><button className="primary">ارسال پیام مستقیم</button>
      </form>
      <form className="card entry-form" onSubmit={e=>{e.preventDefault();if(!staffTaskForm.title.trim())return;setStaffTasks(old=>[{id:Date.now(),...staffTaskForm,done:false},...old]);setStaffTaskForm({...staffTaskForm,title:""});}}>
        <label>مسئول<select value={staffTaskForm.owner} onChange={e=>setStaffTaskForm({...staffTaskForm,owner:e.target.value})}><option>سرایدار</option><option>نگهبان</option></select></label><label>تناوب<select value={staffTaskForm.frequency} onChange={e=>setStaffTaskForm({...staffTaskForm,frequency:e.target.value})}>{frequencies.map(f=><option key={f}>{f}</option>)}</select></label><label>وظیفه جدید<input required value={staffTaskForm.title} onChange={e=>setStaffTaskForm({...staffTaskForm,title:e.target.value})}/></label><button className="primary">افزودن به چک‌لیست</button>
      </form>
      <h3>چک‌لیست و نظارت</h3>
      <div className="checklist-accordion-list">{["سرایدار","نگهبان"].map(owner=><details className="card checklist-accordion" key={owner}><summary>{owner}<small>{staffTasks.filter(t=>t.owner===owner&&t.done).length} از {staffTasks.filter(t=>t.owner===owner).length} انجام‌شده</small></summary><div className="checklist-accordion-body">{staffTasks.filter(t=>t.owner===owner).map(t=><div className="checklist-row" key={t.id}><label><input type="checkbox" checked={t.done} onChange={e=>setStaffTasks(old=>old.map(x=>x.id===t.id?{...x,done:e.target.checked}:x))}/><span>{t.title} · {t.frequency}</span><b>{t.done?"انجام شد":"باقی‌مانده"}</b></label><button type="button" className="text-button" onClick={()=>{if(window.confirm("این وظیفه از چک‌لیست کارکنان حذف شود؟"))setStaffTasks(old=>old.filter(x=>x.id!==t.id));}}>حذف</button></div>)}</div></details>)}</div>
      <h3>درخواست‌های کارکنان</h3><div className="card list-card">{staffRequests.length?staffRequests.map(x=><article className="resolution-item" key={x.id}><div className="resolution-date">{x.date} · {x.from}</div><h3>{x.title}</h3><p>{x.detail}</p><select value={x.status} onChange={e=>setStaffRequests(old=>old.map(y=>y.id===x.id?{...y,status:e.target.value}:y))}><option>در انتظار بررسی مدیر</option><option>در حال پیگیری</option><option>انجام شد</option><option>رد شد</option></select></article>):<p className="empty-state">درخواستی ثبت نشده است.</p>}</div>
    </> : ["سرایدار","نگهبان"].includes(role) ? <>
      <div className="section-heading"><div><h2>وظایف من · {role}</h2><p>چک‌لیست را انجام دهید و وضعیت هر مورد را ثبت کنید.</p></div></div>
      <div className="checklist-accordion-list">{frequencies.map(f=>{const list=staffTasks.filter(t=>t.owner===role&&t.frequency===f);if(!list.length)return null;return <details className="card checklist-accordion" key={f}><summary>{f}<small>{list.filter(t=>t.done).length} از {list.length} انجام‌شده</small></summary><div className="checklist-accordion-body">{list.map(t=><label className="checklist-row" key={t.id}><input type="checkbox" checked={t.done} onChange={e=>setStaffTasks(old=>old.map(x=>x.id===t.id?{...x,done:e.target.checked}:x))}/><span>{t.title}</span><b>{t.done?"انجام شد":"باقی‌مانده"}</b></label>)}</div></details>;})}</div>
      <form className="card entry-form" onSubmit={submitStaffRequest}><label>موضوع درخواست<input required value={staffRequestForm.title} onChange={e=>setStaffRequestForm({...staffRequestForm,title:e.target.value})}/></label><label className="wide-field">شرح درخواست<textarea rows={3} value={staffRequestForm.detail} onChange={e=>setStaffRequestForm({...staffRequestForm,detail:e.target.value})}/></label><button className="primary">ارسال درخواست به مدیر</button></form>
      <div className="card list-card"><h3>وضعیت درخواست‌های من</h3>{staffRequests.filter(x=>x.from===role).map(x=><p key={x.id}>{x.title} · {x.status}</p>)}</div>
    </> : <div className="card placeholder-panel">این بخش فقط برای مدیر، سرایدار و نگهبان فعال است.</div>}
    <p className="hint">این نسخه نمایشی داده‌ها را در حافظه مرورگر همین دستگاه نگه می‌دارد. برای دریافت پیام و همگام‌سازی واقعی میان دستگاه‌های مدیر و کارکنان، ورود امن و پایگاه‌داده مرکزی لازم است.</p>
  </div>;

  return null;
}
