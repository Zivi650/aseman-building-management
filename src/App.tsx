import { useEffect, useMemo, useState, type FormEvent, type CSSProperties } from "react";
import { calculateWaterBill, type WaterUnit } from "./water";
import OperationsHub from "./operations";

type Resident = { id: number; unit: string; name: string; phone: string; role: string; };
type Transaction = { id: number; title: string; category: string; amount: number; date: string; account: "جاری"|"عمرانی"|"فوق‌العاده"; kind: "هزینه"|"دریافت"; };
type Transfer = { id:number; from:"جاری"|"عمرانی"|"فوق‌العاده"; to:"جاری"|"عمرانی"|"فوق‌العاده"; amount:number; detail:string; boardVotes:number[]; managerApproved:boolean; accountantApproved:boolean; status:string; };

type Resolution = { id: number; title: string; detail: string; date: string; image?: string; };
type Role = "مدیر"|"حسابدار"|"عضو هیئت‌مدیره"|"مسئول خرید"|"مسئول تأسیسات"|"مسئول فضای سبز"|"سرایدار"|"نگهبان"|"ساکن";

const rolePages: Record<Role, string[]> = {
  "مدیر": ["خروجی اکسل","خروجی ورد","نمای کلی","مدیریت آب","امور مالی","ساکنان","هیئت‌مدیره","تأسیسات","خرید و تدارکات","مدیریت دسترسی","حساب کاربری و پرداخت","درخواست خرید","درخواست‌ها و گزارش‌ها","اسناد و مدارک","چک‌لیست‌ها","فضای سبز","سرایداری و نگهبانی","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"],
  "حسابدار": ["خروجی اکسل","خروجی ورد","نمای کلی","مدیریت آب","امور مالی","حساب کاربری و پرداخت","درخواست خرید","درخواست‌ها و گزارش‌ها","اسناد و مدارک","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"],
  "عضو هیئت‌مدیره": ["خروجی اکسل","خروجی ورد","نمای کلی","امور مالی","هیئت‌مدیره","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"],
  "مسئول خرید": ["نمای کلی","خرید و تدارکات","درخواست خرید","درخواست‌ها و گزارش‌ها","اسناد و مدارک","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"],
  "مسئول تأسیسات": ["نمای کلی","مدیریت آب","تأسیسات","درخواست خرید","درخواست‌ها و گزارش‌ها","چک‌لیست‌ها","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"],
  "مسئول فضای سبز": ["نمای کلی","درخواست خرید","درخواست‌ها و گزارش‌ها","چک‌لیست‌ها","فضای سبز","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"],
  "سرایدار": ["نمای کلی","سرایداری و نگهبانی","صندوق پیام‌ها"],
  "نگهبان": ["نمای کلی","سرایداری و نگهبانی","صندوق پیام‌ها"],
  "ساکن": ["نمای کلی","مدیریت آب","خدمات","درخواست‌ها و گزارش‌ها","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها"]
};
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
  const [buildingName,setBuildingName]=useState(()=>localStorage.getItem("aseman-building-name")||"");
  const [buildingNameDraft,setBuildingNameDraft]=useState(()=>localStorage.getItem("aseman-building-name")||"");
  const [iconColor,setIconColor]=useState("#d4b875");
  const [backgroundColor,setBackgroundColor]=useState("#f4f6fa");
  const [backgroundImage,setBackgroundImage]=useState("");
  const [calcExpression,setCalcExpression]=useState("");
  const [calcResult,setCalcResult]=useState("");
  const [notes,setNotes]=useState<{id:number;text:string;date:string}[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-notes")||"[]");}catch{return [];}});
  const [noteDraft,setNoteDraft]=useState("");
  const [reminders,setReminders]=useState<{id:number;text:string;when:string;done:boolean}[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-reminders")||"[]");}catch{return [];}});
  const [reminderDraft,setReminderDraft]=useState({text:"",when:""});
  useEffect(()=>{try{localStorage.setItem("aseman-notes",JSON.stringify(notes));}catch{}},[notes]);
  useEffect(()=>{try{localStorage.setItem("aseman-reminders",JSON.stringify(reminders));}catch{}},[reminders]);
  const shellStyle={ "--app-bg": backgroundColor, "--icon-color": iconColor, backgroundImage: backgroundImage ? `linear-gradient(rgba(244,246,250,.88),rgba(244,246,250,.88)),url("${backgroundImage}")` : undefined } as CSSProperties;
  const [role,setRole]=useState<Role>("مدیر");
  const [financeForResidents,setFinanceForResidents]=useState(false);
  const [residentExpenseWindow,setResidentExpenseWindow]=useState(false);
  const [expenseWindowEnd,setExpenseWindowEnd]=useState("");
  const residentExpenseAccessOpen=residentExpenseWindow && (!expenseWindowEnd || new Date(expenseWindowEnd+"T23:59:59")>=new Date());
  const [waterBillPublished,setWaterBillPublished]=useState(false);
  const [waterBillReceipt,setWaterBillReceipt]=useState("");
  const [activeResidentUnit,setActiveResidentUnit]=useState("۱");
  const [transferForm,setTransferForm]=useState({from:"جاری" as "جاری"|"عمرانی"|"فوق‌العاده",to:"عمرانی" as "جاری"|"عمرانی"|"فوق‌العاده",amount:"",detail:""});
  const [transfers,setTransfers]=useState<Transfer[]>([]);

  const [board,setBoard]=useState([{id:1,name:"مریم احمدی",active:true},{id:2,name:"حسین کریمی",active:false}]);
  const [boardName,setBoardName]=useState("");
  const [work,setWork]=useState<WorkItem[]>([]);
  const [buy,setBuy]=useState<BuyItem[]>([]);
  const [workForm,setWorkForm]=useState({title:"",place:"",detail:"",priority:"عادی"});
  const [buyForm,setBuyForm]=useState({title:"",qty:"1",cost:"",supplier:""});
  const [amount,setAmount]=useState("480000");
  const [includeCommon,setIncludeCommon]=useState(false);
  const [inboxUnread,setInboxUnread]=useState(0);
  const [commonConsumption,setCommonConsumption]=useState("0");
  const [commonMode,setCommonMode]=useState<"equal"|"by-consumption">("equal");
  const [units,setUnits]=useState(demoUnits);
  const [notice,setNotice]=useState("");
  const [residents,setResidents]=useState<Resident[]>([
    {id:1,unit:"۱",name:"علی رضایی",phone:"—",role:"مالک"},
    {id:2,unit:"۲",name:"مریم احمدی",phone:"—",role:"مستأجر"},
    {id:3,unit:"۳",name:"حسین کریمی",phone:"—",role:"مالک"}
  ]);
  const [services,setServices]=useState<{id:number;name:string;price:number;active:boolean}[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-services-v1")||"")||[{id:1,name:"کارواش",price:0,active:true},{id:2,name:"آسانسور باربر",price:0,active:true},{id:3,name:"مراسمات",price:0,active:true}];}catch{return [{id:1,name:"کارواش",price:0,active:true},{id:2,name:"آسانسور باربر",price:0,active:true},{id:3,name:"مراسمات",price:0,active:true}];}});
  const [serviceRequests,setServiceRequests]=useState<{id:number;serviceId:number;serviceName:string;resident:string;unit:string;amount:number;status:"در انتظار پرداخت"|"پرداخت شد";date:string}[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-service-requests-v1")||"[]");}catch{return [];}});
  const [serviceForm,setServiceForm]=useState({name:"",price:""});
  const [servicePriceDrafts,setServicePriceDrafts]=useState<Record<number,string>>({});
  const [serviceRequestForm,setServiceRequestForm]=useState({resident:"",unit:""});
  type DuesKind="شارژ جاری"|"عمرانی"|"فوق‌العاده";
  type DuesAssessment={id:number;period:string;kind:DuesKind;perUnit:number;date:string};
  type DuesPayment={id:number;assessmentId:number;unit:string;resident:string;amount:number;date:string};
  const [duesAssessments,setDuesAssessments]=useState<DuesAssessment[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-dues-assessments-v1")||"[]");}catch{return [];}});
  const [duesPayments,setDuesPayments]=useState<DuesPayment[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-dues-payments-v1")||"[]");}catch{return [];}});
  const [duesAssessmentForm,setDuesAssessmentForm]=useState({period:new Date().toISOString().slice(0,7),kind:"شارژ جاری" as DuesKind,perUnit:""});
  const [duesPaymentForm,setDuesPaymentForm]=useState({assessmentId:"",unit:"",resident:"",amount:""});
  useEffect(()=>{try{localStorage.setItem("aseman-dues-assessments-v1",JSON.stringify(duesAssessments));}catch{}},[duesAssessments]);
  useEffect(()=>{try{localStorage.setItem("aseman-dues-payments-v1",JSON.stringify(duesPayments));}catch{}},[duesPayments]);
  useEffect(()=>{try{localStorage.setItem("aseman-services-v1",JSON.stringify(services));}catch{}},[services]);
  useEffect(()=>{try{localStorage.setItem("aseman-service-requests-v1",JSON.stringify(serviceRequests));}catch{}},[serviceRequests]);
  const [transactions,setTransactions]=useState<Transaction[]>([
    {id:1,title:"قبض آب دوره جاری",category:"آب",amount:480000,date:today(),account:"جاری",kind:"هزینه"},
    {id:2,title:"نظافت راه‌پله",category:"خدمات",amount:850000,date:today(),account:"جاری",kind:"هزینه"},
    {id:3,title:"شارژ ماهانه",category:"شارژ",amount:3000000,date:today(),account:"جاری",kind:"دریافت"},
    {id:4,title:"ذخیره تعمیرات اساسی",category:"ذخیره",amount:5000000,date:today(),account:"عمرانی",kind:"دریافت"},
    {id:5,title:"هزینه غیرمترقبه",category:"تعمیرات",amount:1200000,date:today(),account:"فوق‌العاده",kind:"هزینه"}
  ]);
  const [resolutions,setResolutions]=useState<Resolution[]>(()=>{try{return JSON.parse(localStorage.getItem("aseman-resolutions")||"") as Resolution[];}catch{return [];} });
  useEffect(()=>{try{localStorage.setItem("aseman-resolutions",JSON.stringify(resolutions));}catch{setNotice("ذخیره اطلاعیه ناموفق بود؛ احتمالاً فضای مرورگر کافی نیست.");}},[resolutions]);
  const [residentForm,setResidentForm]=useState({unit:"",name:"",phone:"",role:"مالک"});
  const [transactionForm,setTransactionForm]=useState({title:"",category:"شارژ",amount:"",account:"جاری" as "جاری"|"عمرانی"|"فوق‌العاده",kind:"هزینه" as "هزینه"|"دریافت"});
  const [resolutionForm,setResolutionForm]=useState({title:"",detail:""});
  const [resolutionImage,setResolutionImage]=useState("");
  const [noteDate,setNoteDate]=useState(()=>new Date().toISOString().slice(0,10));
  const allocations=useMemo(()=>{
    try{return calculateWaterBill(Number(amount),units,includeCommon,Number(commonConsumption),commonMode);}
    catch{return [];}
  },[amount,units,includeCommon,commonConsumption,commonMode]);
  const nav=["نمای کلی","مدیریت آب","امور مالی","ساکنان","هیئت‌مدیره","تأسیسات","خرید و تدارکات","مدیریت دسترسی","حساب کاربری و پرداخت","درخواست خرید","صندوق پیام‌ها","درخواست‌ها و گزارش‌ها","اسناد و مدارک","چک‌لیست‌ها","فضای سبز","تنظیمات ظاهری","ماشین حساب","یادداشت و یادآوری","اشتراک و تعرفه‌ها","خروجی اکسل","خروجی ورد","سرایداری و نگهبانی"];
  const visibleNav=nav.filter(item=>rolePages[role].includes(item));
  const updateUnit=(index:number,key:"previousReading"|"currentReading",value:number)=>setUnits(old=>old.map((u,i)=>i===index?{...u,[key]:value}:u));
  const exportOfficeReport=(format:"excel"|"word")=>{
    const accounts=(["جاری","عمرانی","فوق‌العاده"] as const).map(account=>({account,balance:transactions.filter(t=>t.account===account).reduce((sum,t)=>sum+(t.kind==="دریافت"?t.amount:-t.amount),0)}));
    const rows=[["شرح","نوع","حساب","دسته‌بندی","تاریخ","مبلغ (تومان)"],...transactions.map(t=>[t.title,t.kind,t.account,t.category,t.date,String(t.amount)])];
    const esc=(v:unknown)=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    const makeTable=(data:unknown[][])=>"<table border='1' cellspacing='0' cellpadding='6'><tbody>"+data.map((row,i)=>"<tr>"+row.map(cell=>i===0?"<th>"+esc(cell)+"</th>":"<td>"+esc(cell)+"</td>").join("")+"</tr>").join("")+"</tbody></table>";
    const summary=makeTable([["حساب","مانده (تومان)"],...accounts.map(x=>[x.account,String(x.balance)])]);
    const details=makeTable(rows);
    const html="<html><head><meta charset='UTF-8'><style>body{font-family:Tahoma;direction:rtl}table{border-collapse:collapse;width:100%}th{background:#e8edf5}td,th{padding:7px;text-align:right}</style></head><body dir='rtl'><h1>گزارش مالی ساختمان آسمان</h1><p>تاریخ تهیه: "+today()+"</p><h2>خلاصه مانده حساب‌ها</h2>"+summary+"<h2>گردش مالی</h2>"+details+"</body></html>";
    const blob=new Blob(["\\ufeff",html],{type:format==="excel"?"application/vnd.ms-excel;charset=utf-8":"application/msword;charset=utf-8"});
    const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=format==="excel"?"گزارش-مالی-آسمان.xls":"گزارش-مالی-آسمان.doc";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
    setNotice(format==="excel"?"گزارش اکسل آماده شد.":"گزارش ورد آماده شد.");
  };

  function calculateExpression(){
    const raw=calcExpression.replace(/\s/g,"");
    if(!raw||!/^[0-9+*/().%-]+$/.test(raw)){setCalcResult("عبارت نامعتبر است");return;}
    try{
      let i=0;
      const number=():number=>{let sign=1;if(raw[i]==="+")i++;else if(raw[i]==="-"){sign=-1;i++;}let value:number;if(raw[i]==="("){i++;value=expression();if(raw[i]!==")")throw Error();i++;}else{const start=i;while(i<raw.length&&/[0-9.]/.test(raw[i]))i++;if(start===i)throw Error();value=Number(raw.slice(start,i));if(!Number.isFinite(value))throw Error();}return sign*value;};
      const term=():number=>{let v=number();while(raw[i]==="*"||raw[i]==="/"||raw[i]==="%"){const op=raw[i++],n=number();if((op==="/"||op==="%")&&n===0)throw Error();v=op==="*"?v*n:op==="/"?v/n:v%n;}return v;};
      const expression=():number=>{let v=term();while(raw[i]==="+"||raw[i]==="-"){const op=raw[i++],n=term();v=op==="+"?v+n:v-n;}return v;};
      const result=expression();if(i!==raw.length||!Number.isFinite(result))throw Error();setCalcResult(new Intl.NumberFormat("fa-IR",{maximumFractionDigits:8}).format(result));
    }catch{setCalcResult("عبارت نامعتبر است");}
  }
  function addNote(e:FormEvent){e.preventDefault();if(!noteDraft.trim())return;setNotes(old=>[{id:Date.now(),text:noteDraft.trim(),date:new Date(noteDate+"T12:00:00").toLocaleDateString("fa-IR")},...old]);setNoteDraft("");setNoteDate(new Date().toISOString().slice(0,10));setNotice("یادداشت روزانه ذخیره شد.");}
  function addReminder(e:FormEvent){e.preventDefault();if(!reminderDraft.text.trim()||!reminderDraft.when)return;setReminders(old=>[{id:Date.now(),text:reminderDraft.text.trim(),when:reminderDraft.when,done:false},...old]);setReminderDraft({text:"",when:""});setNotice("یادآوری ثبت شد.");}
  function addResident(e:FormEvent){
    e.preventDefault();
    if(!residentForm.unit.trim()||!residentForm.name.trim())return;
    setResidents(old=>[...old,{...residentForm,id:Date.now()}]);
    setResidentForm({unit:"",name:"",phone:"",role:"مالک"});
    setNotice("ساکن به فهرست نمایشی اضافه شد.");
  }
  function requestService(service:{id:number;name:string;price:number;active:boolean}){if(!serviceRequestForm.resident.trim()||!serviceRequestForm.unit.trim()||service.price<=0){setNotice(service.price<=0?"هزینه این خدمت هنوز توسط مدیر یا امور مالی تعیین نشده است.":"نام و شماره واحد را وارد کنید.");return;}setServiceRequests(old=>[{id:Date.now(),serviceId:service.id,serviceName:service.name,resident:serviceRequestForm.resident.trim(),unit:serviceRequestForm.unit.trim(),amount:service.price,status:"در انتظار پرداخت",date:today()},...old]);setServiceRequestForm({resident:"",unit:""});setNotice("درخواست خدمت ثبت شد؛ پس از پرداخت، مدیر یا امور مالی آن را تأیید می‌کند.");}
  function confirmServicePayment(id:number){const req=serviceRequests.find(x=>x.id===id);if(!req||req.status==="پرداخت شد")return;setTransactions(old=>[{id:Date.now(),title:req.serviceName+" · واحد "+req.unit+" · "+req.resident,category:"درآمدها",amount:req.amount,date:today(),account:"جاری",kind:"دریافت"},...old]);setServiceRequests(old=>old.map(x=>x.id===id?{...x,status:"پرداخت شد"}:x));setNotice("دریافت خدمت در درآمدها ثبت و به حساب جاری اضافه شد.");}

  function createDuesAssessment(e:React.FormEvent){e.preventDefault();const perUnit=Number(duesAssessmentForm.perUnit);if(!duesAssessmentForm.period||!Number.isFinite(perUnit)||perUnit<=0){setNotice("دوره و مبلغ معتبر را وارد کنید.");return;}if(duesAssessments.some(x=>x.period===duesAssessmentForm.period&&x.kind===duesAssessmentForm.kind)){setNotice("برای این نوع شارژ در این دوره قبلاً صورتحساب صادر شده است.");return;}setDuesAssessments(old=>[{id:Date.now(),period:duesAssessmentForm.period,kind:duesAssessmentForm.kind,perUnit,date:today()},...old]);setDuesAssessmentForm(x=>({...x,perUnit:""}));setNotice("بدهی این دوره برای تمام واحدهای ثبت‌شده تعریف شد.");}
  function recordDuesPayment(e:React.FormEvent){e.preventDefault();const assessment=duesAssessments.find(x=>x.id===Number(duesPaymentForm.assessmentId));const amount=Number(duesPaymentForm.amount);if(!assessment||!duesPaymentForm.unit||!duesPaymentForm.resident.trim()||!Number.isFinite(amount)||amount<=0){setNotice("اطلاعات پرداخت را کامل و معتبر وارد کنید.");return;}const paid=duesPayments.filter(x=>x.assessmentId===assessment.id&&x.unit===duesPaymentForm.unit).reduce((s,x)=>s+x.amount,0);const remaining=Math.max(0,assessment.perUnit-paid);if(amount>remaining){setNotice("مبلغ پرداخت از مانده بدهی این واحد بیشتر است.");return;}const payment={id:Date.now(),assessmentId:assessment.id,unit:duesPaymentForm.unit,resident:duesPaymentForm.resident.trim(),amount,date:today()};setDuesPayments(old=>[payment,...old]);const account=assessment.kind==="شارژ جاری"?"جاری":assessment.kind==="عمرانی"?"عمرانی":"فوق‌العاده";setTransactions(old=>[{id:payment.id,title:assessment.kind+" · دوره "+assessment.period+" · واحد "+payment.unit+" · "+payment.resident,category:assessment.kind,amount,date:payment.date,account,kind:"دریافت"},...old]);setDuesPaymentForm({assessmentId:"",unit:"",resident:"",amount:""});setNotice("قسط پرداختی ثبت و به حساب مربوطه اضافه شد.");}
  const duesPaid=(assessmentId:number,unit:string)=>duesPayments.filter(x=>x.assessmentId===assessmentId&&x.unit===unit).reduce((s,x)=>s+x.amount,0);
  function addTransaction(e:React.FormEvent){
    e.preventDefault();
    const value=Number(transactionForm.amount);
    if(!transactionForm.title.trim()||!Number.isFinite(value)||value<=0)return;
    setTransactions(old=>[{...transactionForm,amount:value,id:Date.now(),date:today()},...old]);
    setTransactionForm({title:"",category:"شارژ",amount:"",account:"جاری",kind:"هزینه"});
    setNotice("تراکنش به فهرست نمایشی اضافه شد.");
  }
  function addWork(e:FormEvent){e.preventDefault();if(!workForm.title.trim()||!workForm.place.trim())return;setWork(old=>[{...workForm,id:Date.now(),status:"جدید",date:today()},...old]);setWorkForm({title:"",place:"",detail:"",priority:"عادی"});setNotice("درخواست تأسیسات ثبت شد.");}
  function addBuy(e:FormEvent){e.preventDefault();const qty=Number(buyForm.qty),cost=Number(buyForm.cost);if(!buyForm.title.trim()||!Number.isInteger(qty)||qty<1||!Number.isFinite(cost)||cost<0)return;setBuy(old=>[{...buyForm,qty,cost,id:Date.now(),status:"در انتظار تأیید",date:today()},...old]);setBuyForm({title:"",qty:"1",cost:"",supplier:""});setNotice("درخواست خرید ثبت شد.");}
  function addMember(e:FormEvent){e.preventDefault();if(!boardName.trim())return;setBoard(old=>[...old,{id:Date.now(),name:boardName.trim(),active:true}]);setBoardName("");setNotice("عضو با دسترسی فعال اضافه شد.");}
  function handleResolutionImage(file?:File){
    if(!file)return;
    if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){setNotice("فرمت مجاز: JPG، PNG، WEBP یا GIF.");return;}
    if(file.size>1500*1024){setNotice("برای جلوگیری از خطای ذخیره مرورگر، حجم عکس باید حداکثر ۱.۵ مگابایت باشد.");return;}
    const reader=new FileReader();
    reader.onerror=()=>setNotice("خواندن فایل تصویر ناموفق بود؛ لطفاً عکس دیگری انتخاب کنید.");
    reader.onload=()=>{if(typeof reader.result==="string"&&reader.result.startsWith("data:image/")){setResolutionImage(reader.result);setNotice("عکس با موفقیت انتخاب شد؛ پیش‌نمایش را بررسی و سپس ثبت کنید.");}else setNotice("فایل انتخاب‌شده تصویر معتبر نیست.");};
    reader.readAsDataURL(file);
  }
  function addResolution(e:React.FormEvent){
    e.preventDefault();
    if(!resolutionForm.title.trim())return;
    setResolutions(old=>[{...resolutionForm,id:Date.now(),date:today(),...(resolutionImage?{image:resolutionImage}:{})},...old]);
    setResolutionForm({title:"",detail:""});setResolutionImage("");
    setNotice("اطلاعیه در تابلو ثبت شد.");
  }
  const resolutionComposer=(<form className="card entry-form resolution-form" onSubmit={addResolution}>
    <label>{role==="حسابدار"?"عنوان اطلاعیه":"عنوان مصوبه یا اطلاعیه"}<input value={resolutionForm.title} onChange={e=>setResolutionForm({...resolutionForm,title:e.target.value})} placeholder="عنوان مصوبه یا اطلاعیه" required/></label>
    <label className="wide-field">توضیحات<textarea value={resolutionForm.detail} onChange={e=>setResolutionForm({...resolutionForm,detail:e.target.value})} rows={3} placeholder="متن مصوبه و جزئیات"/></label>
    <div className="wide-field upload-image-field"><strong>افزودن عکس به اطلاعیه یا مصوبه</strong><input type="file" accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif" onChange={e=>handleResolutionImage(e.target.files?.[0])}/><small>پس از انتخاب عکس، پیش‌نمایش نمایش داده می‌شود. حداکثر حجم ۱.۵ مگابایت.</small>{resolutionImage&&<div className="upload-preview-wrap"><img className="resolution-upload-preview" src={resolutionImage} alt="پیش‌نمایش عکس انتخاب‌شده"/><button type="button" className="text-button" onClick={()=>setResolutionImage("")}>حذف عکس انتخاب‌شده</button></div>}</div>
    <button className="primary" type="submit">ثبت و انتشار در تابلو</button>
  </form>);

  return <div className="app-shell" style={shellStyle}>
    <aside className="sidebar">
      <div className="brand"><img className="brand-logo" src="aseman-logo.svg" alt="لوگوی آسمان"/><div><strong>{buildingName || "آسمان"}</strong><small>مدیریت هوشمند ساختمان</small></div></div>
      <div className="side-label">منوی اصلی</div>
      <nav>{visibleNav.map((item,index)=><button key={item} className={page===item?"nav-item active":"nav-item"} onClick={()=>{setPage(item);setNotice("");}}><span>{["⌂","◉","▤","♙","♧","⚙","▣","⚿","✉","▧","✉","▤","☑","♣","⚙","◈","＋","✎","◷","⇩","▤"][nav.indexOf(item)]}</span>{item}{item==="صندوق پیام‌ها"&&inboxUnread>0&&<b className="tag">{inboxUnread.toLocaleString("fa-IR")}</b>}</button>)}</nav>
      <div className="sidebar-bottom"><span className="status-dot"/> نسخه نمایشی سامانه</div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">{buildingName || "سامانه مدیریت ساختمان آسمان"}</span><h1>{page}</h1></div></header>
      <section className="content">
        {(page==="خروجی اکسل"||page==="خروجی ورد")&&<div className="card placeholder-panel">
          <h2>دریافت گزارش‌های ساختمان</h2>
          <p>گزارش شامل مانده سه حساب و گردش مالی ثبت‌شده است.</p>
          <p className="hint">فایل‌ها با قالب سازگار با Microsoft Excel و Word تهیه می‌شوند. دسترسی به گزارش مالی فقط برای مدیر، حسابدار و عضو هیئت‌مدیره فعال است.</p>
          <button className="primary" type="button" onClick={()=>exportOfficeReport(page==="خروجی اکسل"?"excel":"word")}>{page==="خروجی اکسل"?"دریافت فایل اکسل (.xls)":"دریافت فایل ورد (.doc)"}</button>
        </div>}
        {page==="نمای کلی"&&<>
          
          {!buildingName && role==="مدیر" && <form className="card entry-form building-setup-card" onSubmit={e=>{e.preventDefault();const name=buildingNameDraft.trim();if(!name)return;setBuildingName(name);localStorage.setItem("aseman-building-name",name);}}><div className="wide-field"><h2>به سامانه آسمان خوش آمدید</h2><p>برای شروع، مدیر نام ساختمان را تعریف کند.</p></div><label className="wide-field">نام ساختمان<input required autoFocus value={buildingNameDraft} onChange={e=>setBuildingNameDraft(e.target.value)} placeholder="مثلاً مجتمع مسکونی آسمان"/></label><button className="primary">ثبت نام ساختمان و شروع کار</button></form>}
          <div className="welcome dashboard-welcome"><div><span className="welcome-kicker">ASEMAN · BUILDING MANAGEMENT</span><h2>{buildingName ? `مدیریت ${buildingName}` : "مدیریت ساختمان، ساده و شفاف"}</h2><p>همه امور ساختمان در یک فضای منظم و یکپارچه.</p></div><div className="welcome-mark" aria-hidden="true">آ</div></div>
          <div className="role-switcher card"><div className="role-current"><span className="role-avatar" aria-hidden="true">♙</span><div><b>{role}</b><small>نقش فعال</small></div></div><div className="role-tools"><select value={role} onChange={e=>{const nextRole=e.target.value as Role;setRole(nextRole);if(!rolePages[nextRole].includes(page))setPage("نمای کلی");}} aria-label="انتخاب نقش">{(["مدیر","حسابدار","عضو هیئت‌مدیره","مسئول خرید","مسئول تأسیسات","مسئول فضای سبز","سرایدار","نگهبان","ساکن"] as Role[]).map(x=><option key={x}>{x}</option>)}</select><button className="role-icon-button" type="button" onClick={()=>setPage("تنظیمات ظاهری")} title="تنظیمات ظاهری" aria-label="تنظیمات ظاهری">⚙</button><button className="role-icon-button" type="button" onClick={()=>setPage("صندوق پیام‌ها")} title="صندوق پیام‌ها" aria-label="صندوق پیام‌ها">✉{inboxUnread>0&&<i>{inboxUnread.toLocaleString("fa-IR")}</i>}</button></div></div>
          {role==="مدیر"&&<div className="stats">
            <article className="stat card"><span>واحدهای تعریف‌شده</span><strong>{units.length.toLocaleString("fa-IR")}</strong><small>نمونه اولیه</small></article>
            <article className="stat card"><span>ساکنان ثبت‌شده</span><strong>{residents.length.toLocaleString("fa-IR")}</strong><small>در فهرست نمایشی</small></article>
            <article className="stat card"><span>تراکنش‌های ثبت‌شده</span><strong>{transactions.length.toLocaleString("fa-IR")}</strong><small>در این نشست</small></article>
          </div>}
          <div className="section-heading"><div><h2>تابلوی اعلانات و مصوبات</h2><p>آخرین موارد ثبت‌شده</p></div><button className="text-button" onClick={()=>setPage("هیئت‌مدیره")}>همه اطلاعیه‌ها</button></div>
          {["مدیر","عضو هیئت‌مدیره","حسابدار"].includes(role)&&<>{resolutionComposer}</>}
          <div className="card list-card dashboard-notice-board">{resolutions.slice(0,3).map(r=><article className="resolution-item" key={r.id}><div className="resolution-date">{r.date}</div><h3>{r.title}</h3><p>{r.detail||"بدون توضیحات"}</p>{r.image&&<img className="resolution-image" src={r.image} alt={"تصویر "+r.title}/>}</article>)}{resolutions.length===0&&<div className="empty-state">هنوز اطلاعیه‌ای ثبت نشده است.</div>}</div>
          
          <div className="section-heading spaced"><div><h2>دسترسی سریع</h2><p>ورود به بخش‌های سامانه</p></div></div>
          <div className="quick-grid">{visibleNav.filter(item=>item!=="نمای کلی").map((item,i)=><button className="quick-card card" key={item} onClick={()=>setPage(item)}><span>{["◉","▤","♙","♧","⚙","▣","✉","▧","▤","☑","♣","⚙","◈","♧","♣"][nav.indexOf(item)-1]}</span><b>{item}</b><small>ورود به بخش</small></button>)}</div>
        </>}
        {page==="ماشین حساب"&&<>
          <div className="section-heading"><div><h2>ماشین حساب</h2><p>محاسبات روزمره با چهار عمل اصلی، درصد و پرانتز</p></div></div>
          <div className="card calculator-panel">
            <label>عبارت محاسباتی<input className="calculator-display" value={calcExpression} onChange={e=>setCalcExpression(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")calculateExpression();}} placeholder="مثلاً 125000 + 85000 × 2"/></label>
            <div className="calculator-keys">{["7","8","9","÷","4","5","6","×","1","2","3","−","0",".","%","+","(",")","⌫","="].map(k=><button type="button" className={k==="="?"primary":""} key={k} onClick={()=>{if(k==="="){calculateExpression();return;}if(k==="⌫"){setCalcExpression(v=>v.slice(0,-1));return;}setCalcExpression(v=>v+({"÷":"/","×":"*","−":"-"}[k]||k));}}>{k}</button>)}</div>
            <div className="calculator-result" aria-live="polite"><span>نتیجه</span><strong>{calcResult||"—"}</strong><button type="button" className="text-button" onClick={()=>{setCalcExpression("");setCalcResult("");}}>پاک کردن</button></div>
          </div>
        </>}
        {page==="یادداشت و یادآوری"&&<>
          <div className="section-heading"><div><h2>دفتر یادداشت روزانه</h2><p>یادداشت‌ها و کارهای مهم خود را ثبت و مرور کنید.</p></div></div>
          <form className="card entry-form personal-form" onSubmit={addNote}><label>تاریخ یادداشت<input type="date" value={noteDate} onChange={e=>setNoteDate(e.target.value)} required/></label><label className="wide-field">متن یادداشت<textarea rows={4} value={noteDraft} onChange={e=>setNoteDraft(e.target.value)} placeholder="یادداشت، صورت‌جلسه یا کاری که نباید فراموش شود..." required/></label><button className="primary">ذخیره یادداشت</button></form>
          <div className="card list-card personal-list">{notes.map(n=><article className="personal-item" key={n.id}><div><small>{n.date}</small><p>{n.text}</p></div><button type="button" className="text-button" onClick={()=>setNotes(old=>old.filter(x=>x.id!==n.id))}>حذف</button></article>)}{notes.length===0&&<div className="empty-state">هنوز یادداشتی ثبت نشده است.</div>}</div>
          <div className="section-heading spaced"><div><h2>یادآوری‌ها</h2><p>تاریخ و ساعت انجام کار را مشخص کنید.</p></div></div>
          <form className="card entry-form personal-form" onSubmit={addReminder}><label>عنوان یادآوری<input value={reminderDraft.text} onChange={e=>setReminderDraft({...reminderDraft,text:e.target.value})} required placeholder="مثلاً پرداخت قبض"/></label><label>تاریخ و ساعت<input type="datetime-local" value={reminderDraft.when} onChange={e=>setReminderDraft({...reminderDraft,when:e.target.value})} required/></label><button className="primary">ثبت یادآوری</button></form>
          <div className="card list-card personal-list">{reminders.map(r=><article className="personal-item" key={r.id}><label className="reminder-check"><input type="checkbox" checked={r.done} onChange={e=>setReminders(old=>old.map(x=>x.id===r.id?{...x,done:e.target.checked}:x))}/><span><b className={r.done?"completed":""}>{r.text}</b><small>{new Date(r.when).toLocaleString("fa-IR")}</small></span></label><button type="button" className="text-button" onClick={()=>setReminders(old=>old.filter(x=>x.id!==r.id))}>حذف</button></article>)}{reminders.length===0&&<div className="empty-state">هنوز یادآوری ثبت نشده است.</div>}</div>
          <p className="hint">یادداشت‌ها و یادآوری‌ها روی همین مرورگر ذخیره می‌شوند. در این نسخه اعلان خودکار سیستم‌عامل یا همگام‌سازی با دستگاه‌های دیگر فعال نیست.</p>
        </>}
        {page==="اشتراک و تعرفه‌ها"&&<>
          <div className="section-heading"><div><h2>اشتراک آسمان</h2><p>زیرساخت تعرفه‌گذاری ماهانه و سالانه برای فعال‌سازی در آینده</p></div><span className="tag">به‌زودی</span></div>
          <div className="subscription-grid">
            <article className="card subscription-card"><span className="tag">اشتراک ماهانه</span><h3>پرداخت ماهانه</h3><p>دسترسی به امکانات سامانه با تمدید ماهانه.</p><button className="primary" type="button" disabled>به‌زودی فعال می‌شود</button></article>
            <article className="card subscription-card"><span className="tag">اشتراک سالانه</span><h3>پرداخت سالانه</h3><p>اشتراک یک‌ساله با امکان تعریف تخفیف در زمان عرضه.</p><button className="primary" type="button" disabled>به‌زودی فعال می‌شود</button></article>
          </div>
          <p className="hint">فعلاً هیچ مبلغی دریافت نمی‌شود و درگاه پرداخت یا تمدید خودکار فعال نیست. قیمت‌گذاری، دوره آزمایشی، فاکتور و اتصال امن درگاه در مرحله راه‌اندازی تجاری تعیین خواهند شد.</p>
        </>}
        {page==="تنظیمات ظاهری"&&<>
          <div className="section-heading"><div><h2>شخصی‌سازی محیط کاربری</h2><p>رنگ آیکون‌ها، رنگ زمینه و تصویر پس‌زمینه را برای کل محیط تنظیم کنید.</p></div><span className="tag">قابل استفاده در همه نقش‌ها</span></div>
          <div className="card appearance-panel">
            <label>رنگ آیکون‌ها<input aria-label="رنگ آیکون‌ها" type="color" value={iconColor} onChange={e=>setIconColor(e.target.value)}/></label>
            <label>رنگ پس‌زمینه محیط<input aria-label="رنگ پس‌زمینه" type="color" value={backgroundColor} onChange={e=>setBackgroundColor(e.target.value)}/></label>
            <label className="wide-field">بارگذاری تصویر پس‌زمینه برای تمام صفحات<input type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>2*1024*1024){setNotice("حجم تصویر باید کمتر از ۲ مگابایت باشد.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>setBackgroundImage(String(reader.result||""));reader.readAsDataURL(file);}}/></label>
            <div className="appearance-actions"><button className="primary" type="button" onClick={()=>{setIconColor("#d4b875");setBackgroundColor("#f4f6fa");setBackgroundImage("");}}>بازگشت به رنگ‌های پیش‌فرض</button>{backgroundImage&&<button className="text-button" type="button" onClick={()=>setBackgroundImage("")}>حذف تصویر پس‌زمینه</button>}</div>
          </div>
          <p className="hint">تصویر انتخابی در تمام صفحات این نشست نمایش داده می‌شود. در نسخه فعلی، رنگ‌ها و تصویر پس از بستن یا تازه‌سازی مرورگر ذخیره دائمی نمی‌شوند؛ ذخیره بین دستگاه‌ها به حساب کاربری و فضای ذخیره‌سازی سرور نیاز دارد.</p>
        </>}
        {page==="مدیریت آب"&&<>
          <div className="section-heading"><div><h2>قرائت کنتورها و سهم قبض آب</h2><p>ثبت قرائت توسط مسئول تأسیسات؛ نمایش سهم هر واحد به ساکن پس از انتشار قبض توسط حسابدار</p></div><span className="tag">{waterBillPublished?"قبض منتشر شده":"در انتظار انتشار قبض"}</span></div>
          {["مدیر","مسئول تأسیسات","حسابدار"].includes(role) && <div className="card water-form">
            <h3>ثبت کارکرد کنتور واحدها</h3>
            <p className="hint">مسئول تأسیسات قرائت قبلی و فعلی را وارد می‌کند. هر ساکن فقط اطلاعات واحد خود را می‌بیند.</p>
            <div className="table-wrap"><table><thead><tr><th>واحد</th><th>قرائت قبلی</th><th>قرائت فعلی</th><th>کارکرد دوره</th></tr></thead><tbody>
              {units.map((u,i)=><tr key={u.id}><td>{u.title}</td><td>{u.previousReading}</td><td>{["مدیر","مسئول تأسیسات"].includes(role)?<input className="table-input" type="number" min={u.previousReading} value={u.currentReading} onChange={e=>updateUnit(i,"currentReading",Number(e.target.value))}/>:u.currentReading}</td><td>{Math.max(0,u.currentReading-u.previousReading)} مترمکعب</td></tr>)}
            </tbody></table></div>
          </div>}
          {["مدیر","حسابدار"].includes(role) && <div className="card water-form">
            <h3>ثبت مبلغ قبض آب و انتشار برای ساکنان</h3>
            <label className="field-label">مبلغ کل قبض (تومان)<input value={amount} inputMode="numeric" onChange={e=>{setAmount(e.target.value.replace(/[^0-9]/g,""));setWaterBillPublished(false);}}/></label>
            <label className="check-row"><input type="checkbox" checked={includeCommon} onChange={e=>{setIncludeCommon(e.target.checked);setWaterBillPublished(false);}}/> احتساب مصرف مشاعات</label>
            <div className="common-controls">
              <label>مصرف کنتور مشاعات (مترمکعب)<input type="number" min="0" value={commonConsumption} disabled={!includeCommon} onChange={e=>{setCommonConsumption(e.target.value);setWaterBillPublished(false);}}/></label>
              <label>روش تقسیم هزینه مشاعات<select value={commonMode} disabled={!includeCommon} onChange={e=>{setCommonMode(e.target.value as "equal"|"by-consumption");setWaterBillPublished(false);}}><option value="equal">مساوی بین واحدها</option><option value="by-consumption">متناسب با مصرف واحدها</option></select></label>
            </div>
            <label className="field-label">شماره/نام فایل قبض (در نسخه عملیاتی فایل واقعی بارگذاری می‌شود)<input value={waterBillReceipt} onChange={e=>setWaterBillReceipt(e.target.value)} placeholder="مثلاً قبض آب آبان.pdf"/></label>
            <button className="primary" onClick={()=>setWaterBillPublished(allocations.length>0 && Number(amount)>0)}>تأیید محاسبه و انتشار در کارتابل ساکنان</button>
            <p className="hint">پس از انتشار، مبلغ هر واحد بر اساس مصرف ثبت‌شده در کارتابل همان واحد نمایش داده می‌شود. در این نسخه فایل قبض و داده‌ها هنوز روی سرور ذخیره نمی‌شوند.</p>
          </div>}
          {( ["مدیر","حسابدار"].includes(role) || role==="ساکن") && <div className="card water-form">
            <h3>{role==="ساکن"?"کارتابل آب واحد شما":"خلاصه سهم آب واحدها"}</h3>{role==="ساکن"&&<label className="field-label">واحد شما<select value={activeResidentUnit} onChange={e=>setActiveResidentUnit(e.target.value)}>{units.map(u=><option key={u.id} value={u.title.replace("واحد ","")}>{u.title}</option>)}</select></label>}
            <div className="table-wrap"><table><thead><tr><th>واحد</th><th>کارکرد کنتور</th><th>سهم مشاعات</th><th>مبلغ آب (تومان)</th><th>وضعیت</th></tr></thead><tbody>
              {units.filter(u=>role!=="ساکن" || u.title.replace("واحد ","")===activeResidentUnit).map(u=>{const i=units.findIndex(x=>x.id===u.id);return <tr key={u.id}><td>{u.title}</td><td>{allocations[i]?.consumption??"—"} مترمکعب</td><td>{allocations[i]?money(allocations[i].commonCost):"—"}</td><td className="amount">{waterBillPublished&&allocations[i]?money(allocations[i].total):"پس از انتشار قبض"}</td><td>{waterBillPublished?"منتشرشده":"در انتظار حسابدار"}</td></tr>;})}
            </tbody></table></div>
            {role==="ساکن"&&!waterBillPublished&&<p className="hint">به محض ثبت و انتشار مبلغ قبض توسط حسابدار، مبلغ قابل پرداخت در همین کارتابل نمایش داده خواهد شد.</p>}
          </div>}
          {role==="مسئول فضای سبز"&&<div className="card placeholder-panel">دسترسی به اطلاعات قرائت و سهم قبض آب برای نقش مسئول فضای سبز فعال نیست.</div>}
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
        {page==="خدمات"&&<>
          <div className="section-heading"><div><h2>خدمات ساختمان</h2><p>تعرفه خدمات و ثبت درخواست استفاده برای واحد شما</p></div></div>
          <form className="card entry-form" onSubmit={e=>{e.preventDefault();const id=Number((document.getElementById("resident-service-select") as HTMLSelectElement)?.value);const service=services.find(x=>x.id===id);if(service)requestService(service);}}>
            <label>نام ساکن<input required value={serviceRequestForm.resident} onChange={e=>setServiceRequestForm({...serviceRequestForm,resident:e.target.value})}/></label><label>شماره واحد<input required value={serviceRequestForm.unit} onChange={e=>setServiceRequestForm({...serviceRequestForm,unit:e.target.value})}/></label>
            <label>انتخاب خدمت<select id="resident-service-select">{services.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name} · {money(s.price)}</option>)}</select></label><button className="primary">ثبت درخواست خدمت</button>
          </form>
          <div className="quick-grid">{services.filter(s=>s.active).map(s=><article className="quick-card card" key={s.id}><b>{s.name}</b><strong>{money(s.price)}</strong><small>هزینه قابل پرداخت</small></article>)}</div>
          <div className="card list-card"><h3>درخواست‌های ثبت‌شده</h3>{serviceRequests.map(x=><p key={x.id}>{x.serviceName} · واحد {x.unit} · {money(x.amount)} · {x.status}</p>)}</div>
        </>}
                {page==="امور مالی"&&<>{(["مدیر","حسابدار","عضو هیئت‌مدیره"].includes(role))?<>
          <div className="section-heading"><div><h2>دفتر مالی ساختمان</h2><p>تفکیک حساب‌های جاری، عمرانی و فوق‌العاده</p></div><span className="tag">دفتر مالی</span></div>
          <div className="stats">
            {(["جاری","عمرانی","فوق‌العاده"] as const).map(account=>{const balance=transactions.filter(t=>t.account===account).reduce((s,t)=>s+(t.kind==="دریافت"?t.amount:-t.amount),0);return <article className="stat card" key={account}><span>اعتبار {account}</span><strong>{money(balance)}</strong><small>مانده بر اساس گردش ثبت‌شده</small></article>;})}
          </div>
          <div className="section-heading spaced"><div><h2>درآمدها</h2><p>درآمد خدمات ساختمان به حساب صندوق و بودجه جاری واریز می‌شود.</p></div></div>
          {role==="مدیر"&&<>
            <form className="card entry-form" onSubmit={e=>{e.preventDefault();const price=Number(serviceForm.price);if(!serviceForm.name.trim()||!Number.isFinite(price)||price<0)return;setServices(old=>[...old,{id:Date.now(),name:serviceForm.name.trim(),price,active:true}]);setServiceForm({name:"",price:""});setNotice("خدمت جدید اضافه شد.");}}>
              <label>افزودن خدمت جدید<input required value={serviceForm.name} onChange={e=>setServiceForm({...serviceForm,name:e.target.value})} placeholder="نام خدمت"/></label><label>تعرفه (تومان)<input required type="number" min="0" value={serviceForm.price} onChange={e=>setServiceForm({...serviceForm,price:e.target.value})}/></label><button className="primary">افزودن خدمت</button>
            </form>
            <div className="card table-wrap"><table><thead><tr><th>خدمت</th><th>تعرفه (تومان)</th><th>وضعیت</th><th>اقدام</th></tr></thead><tbody>{services.map(s=><tr key={s.id}><td>{s.name}</td><td><input aria-label={"تعرفه "+s.name} type="number" min="0" value={servicePriceDrafts[s.id]??String(s.price)} onChange={e=>setServicePriceDrafts(old=>({...old,[s.id]:e.target.value}))}/></td><td>{s.active?"فعال":"غیرفعال"}</td><td><button className="text-button" onClick={()=>{const n=Number(servicePriceDrafts[s.id]??s.price);if(!Number.isFinite(n)||n<0)return;setServices(old=>old.map(x=>x.id===s.id?{...x,price:n}:x));setNotice("تعرفه ذخیره شد.");}}>ذخیره تعرفه</button> <button className="text-button" onClick={()=>setServices(old=>old.map(x=>x.id===s.id?{...x,active:!x.active}:x))}>{s.active?"غیرفعال‌سازی":"فعال‌سازی"}</button> <button className="text-button" onClick={()=>{if(window.confirm("این خدمت حذف شود؟"))setServices(old=>old.filter(x=>x.id!==s.id));}}>حذف</button></td></tr>)}</tbody></table></div>
          </>}
          <div className="section-heading spaced"><div><h2>{role==="حسابدار"?"خدمات انجام‌شده و مبالغ واریزی":"گزارش درآمد خدمات"}</h2><p>عنوان خدمت، واحد پرداخت‌کننده، نام ساکن و مبلغ دریافتی</p></div></div>
          <div className="card table-wrap"><table><thead><tr><th>خدمت</th><th>واحد پرداخت‌کننده</th><th>نام ساکن</th><th>مبلغ واریزی</th><th>تاریخ</th>{role==="مدیر"&&<th>وضعیت / اقدام</th>}</tr></thead><tbody>{(role==="مدیر"?serviceRequests:serviceRequests.filter(x=>x.status==="پرداخت شد")).map(x=><tr key={x.id}><td>{x.serviceName}</td><td>{x.unit}</td><td>{x.resident}</td><td>{money(x.amount)}</td><td>{x.date}</td>{role==="مدیر"&&<td>{x.status==="پرداخت شد"?"واریز و ثبت درآمد":<button className="text-button" onClick={()=>confirmServicePayment(x.id)}>تأیید دریافت وجه</button>}</td>}</tr>)}{serviceRequests.filter(x=>role==="مدیر"||x.status==="پرداخت شد").length===0&&<tr><td colSpan={role==="مدیر"?6:5}>موردی ثبت نشده است.</td></tr>}</tbody></table></div>
          <div className="stats">{services.filter(s=>s.active).map(s=><article className="stat card" key={s.id}><span>{s.name}</span><strong>{money(serviceRequests.filter(x=>x.serviceId===s.id&&x.status==="پرداخت شد").reduce((n,x)=>n+x.amount,0))}</strong><small>درآمد تأییدشده</small></article>)}</div>
          {role==="مدیر"&&<>
            <form className="card entry-form" onSubmit={e=>{e.preventDefault();const price=Number(serviceForm.price);if(!serviceForm.name.trim()||!Number.isFinite(price)||price<0)return;setServices(old=>[...old,{id:Date.now(),name:serviceForm.name.trim(),price,active:true}]);setServiceForm({name:"",price:""});setNotice("خدمت جدید به فهرست درآمدها اضافه شد.");}}>
              <label>افزودن خدمت جدید<input required value={serviceForm.name} onChange={e=>setServiceForm({...serviceForm,name:e.target.value})} placeholder="نام خدمت"/></label><label>تعرفه (تومان)<input required type="number" min="0" value={serviceForm.price} onChange={e=>setServiceForm({...serviceForm,price:e.target.value})}/></label><button className="primary">افزودن خدمت به درآمدها</button>
            </form>
            <div className="card table-wrap"><table><thead><tr><th>خدمت</th><th>تعرفه (تومان)</th><th>وضعیت</th><th>اقدام</th></tr></thead><tbody>{services.map(s=><tr key={s.id}><td>{s.name}</td><td><input aria-label={"تعرفه "+s.name} type="number" min="0" value={servicePriceDrafts[s.id]??String(s.price)} onChange={e=>setServicePriceDrafts(old=>({...old,[s.id]:e.target.value}))}/></td><td>{s.active?"فعال":"غیرفعال"}</td><td><button className="text-button" onClick={()=>{const n=Number(servicePriceDrafts[s.id]??s.price);if(!Number.isFinite(n)||n<0)return;setServices(old=>old.map(x=>x.id===s.id?{...x,price:n}:x));setNotice("تعرفه خدمت ذخیره شد.");}}>ذخیره تعرفه</button> <button className="text-button" onClick={()=>setServices(old=>old.map(x=>x.id===s.id?{...x,active:!x.active}:x))}>{s.active?"غیرفعال‌سازی":"فعال‌سازی"}</button></td></tr>)}</tbody></table></div>
          </>}
          <div className="stats">{services.filter(s=>s.active).map(s=><article className="stat card" key={s.id}><span>{s.name}</span><strong>{money(serviceRequests.filter(x=>x.serviceId===s.id&&x.status==="پرداخت شد").reduce((n,x)=>n+x.amount,0))}</strong><small>درآمد ثبت‌شده از این خدمت</small></article>)}</div>
{role==="مدیر"&&          <div className="card table-wrap"><table><thead><tr><th>شرح درآمد</th><th>تاریخ</th><th>مبلغ</th><th>حساب</th></tr></thead><tbody>{transactions.filter(t=>t.category==="درآمدها").map(t=><tr key={t.id}><td>{t.title}</td><td>{t.date}</td><td>{money(t.amount)}</td><td>جاری</td></tr>)}{!transactions.some(t=>t.category==="درآمدها")&&<tr><td colSpan={4}>هنوز درآمد خدماتی ثبت نشده است.</td></tr>}</tbody></table></div>}

          <div className="section-heading spaced"><div><h2>وضعیت شارژ و پرداخت‌های واحدها</h2><p>مدیر و حسابدار می‌توانند بدهی، پرداخت کامل یا اقساط و مانده هر واحد را بررسی کنند.</p></div></div>
          {role==="مدیر"&&<form className="card entry-form" onSubmit={createDuesAssessment}>
            <label>دوره صورتحساب<input type="month" value={duesAssessmentForm.period} onChange={e=>setDuesAssessmentForm({...duesAssessmentForm,period:e.target.value})} required/></label>
            <label>نوع شارژ<select value={duesAssessmentForm.kind} onChange={e=>setDuesAssessmentForm({...duesAssessmentForm,kind:e.target.value as DuesKind})}><option>شارژ جاری</option><option>عمرانی</option><option>فوق‌العاده</option></select></label>
            <label>مبلغ هر واحد (تومان)<input type="number" min="1" value={duesAssessmentForm.perUnit} onChange={e=>setDuesAssessmentForm({...duesAssessmentForm,perUnit:e.target.value})} required/></label><button className="primary">صدور شارژ برای واحدها</button>
          </form>}
          {(role==="مدیر"||role==="حسابدار")&&<form className="card entry-form" onSubmit={recordDuesPayment}>
            <label>صورتحساب<select value={duesPaymentForm.assessmentId} onChange={e=>setDuesPaymentForm({...duesPaymentForm,assessmentId:e.target.value})} required><option value="">انتخاب دوره و نوع شارژ</option>{duesAssessments.map(x=><option key={x.id} value={x.id}>{x.kind} · {x.period} · هر واحد {money(x.perUnit)}</option>)}</select></label>
            <label>شماره واحد<input value={duesPaymentForm.unit} onChange={e=>setDuesPaymentForm({...duesPaymentForm,unit:e.target.value})} required/></label><label>نام پرداخت‌کننده<input value={duesPaymentForm.resident} onChange={e=>setDuesPaymentForm({...duesPaymentForm,resident:e.target.value})} required/></label>
            <label>مبلغ این قسط (تومان)<input type="number" min="1" value={duesPaymentForm.amount} onChange={e=>setDuesPaymentForm({...duesPaymentForm,amount:e.target.value})} required/></label><button className="primary">ثبت قسط پرداختی</button>
          </form>}
          <div className="card table-wrap"><table><thead><tr><th>دوره</th><th>نوع شارژ</th><th>واحد</th><th>بدهی</th><th>پرداخت‌شده</th><th>مانده</th><th>وضعیت</th></tr></thead><tbody>{duesAssessments.flatMap(a=>units.map(u=>{const paid=duesPaid(a.id,u.title.replace("واحد ",""));const remaining=Math.max(0,a.perUnit-paid);return <tr key={a.id+"-"+u.id}><td>{a.period}</td><td>{a.kind}</td><td>{u.title.replace("واحد ","")}</td><td>{money(a.perUnit)}</td><td>{money(paid)}</td><td>{money(remaining)}</td><td>{remaining===0?"تسویه":paid>0?"پرداخت بخشی":"پرداخت‌نشده"}</td></tr>;}))}{duesAssessments.length===0&&<tr><td colSpan={7}>هنوز صورتحسابی صادر نشده است.</td></tr>}</tbody></table></div>
          {role==="مدیر"&&<>
            <form className="card entry-form" onSubmit={addTransaction}>
              <label>شرح تراکنش<input value={transactionForm.title} onChange={e=>setTransactionForm({...transactionForm,title:e.target.value})} required/></label>
              <label>نوع تراکنش<select value={transactionForm.kind} onChange={e=>setTransactionForm({...transactionForm,kind:e.target.value as "هزینه"|"دریافت"})}><option>هزینه</option><option>دریافت</option></select></label>
              <label>حساب<select value={transactionForm.account} onChange={e=>setTransactionForm({...transactionForm,account:e.target.value as "جاری"|"عمرانی"|"فوق‌العاده"})}><option>جاری</option><option>عمرانی</option><option>فوق‌العاده</option></select></label>
              <label>دسته‌بندی<input value={transactionForm.category} onChange={e=>setTransactionForm({...transactionForm,category:e.target.value})}/></label>
              <label>مبلغ (تومان)<input type="number" min="1" value={transactionForm.amount} onChange={e=>setTransactionForm({...transactionForm,amount:e.target.value})} required/></label>
              <button className="primary">ثبت در دفتر مالی</button>
            </form>
            <div className="section-heading"><div><h2>درخواست جابه‌جایی اعتبار بین حساب‌ها</h2><p>جابه‌جایی عمرانی به جاری نیازمند رأی دوسوم اعضای فعال هیئت‌مدیره و تأیید مدیر و حسابدار است.</p></div></div>
            {role==="حسابدار"&&<form className="card entry-form" onSubmit={e=>{e.preventDefault();const n=Number(transferForm.amount);if(!n||transferForm.from===transferForm.to)return;setTransfers(old=>[{...transferForm,id:Date.now(),amount:n,boardVotes:[],managerApproved:false,accountantApproved:false,status:transferForm.from==="عمرانی"&&transferForm.to==="جاری"?"در انتظار تأییدهای الزامی":"در انتظار ثبت حسابدار"},...old]);setTransferForm({from:"جاری",to:"عمرانی",amount:"",detail:""});}}>
              <label>از حساب<select value={transferForm.from} onChange={e=>setTransferForm({...transferForm,from:e.target.value as typeof transferForm.from})}><option>جاری</option><option>عمرانی</option><option>فوق‌العاده</option></select></label>
              <label>به حساب<select value={transferForm.to} onChange={e=>setTransferForm({...transferForm,to:e.target.value as typeof transferForm.to})}><option>جاری</option><option>عمرانی</option><option>فوق‌العاده</option></select></label>
              <label>مبلغ (تومان)<input type="number" min="1" value={transferForm.amount} onChange={e=>setTransferForm({...transferForm,amount:e.target.value})} required/></label>
              <label>علت جابه‌جایی<input value={transferForm.detail} onChange={e=>setTransferForm({...transferForm,detail:e.target.value})} required/></label>
              <button className="primary">ثبت درخواست انتقال</button>
            </form>}
            <div className="card table-wrap"><table><thead><tr><th>مسیر انتقال</th><th>مبلغ</th><th>رأی هیئت‌مدیره</th><th>تأیید مدیر</th><th>تأیید حسابدار</th><th>وضعیت</th><th>اقدام</th></tr></thead><tbody>
              {transfers.map(t=>{const special=t.from==="عمرانی"&&t.to==="جاری";const required=Math.ceil(board.filter(x=>x.active).length*2/3);const approved=t.boardVotes.length>=required&&t.managerApproved&&t.accountantApproved;return <tr key={t.id}><td>{t.from} ← {t.to}<br/><small>{t.detail}</small></td><td>{money(t.amount)}</td><td>{t.boardVotes.length}/{required}</td><td>{t.managerApproved?"بله":"خیر"}</td><td>{t.accountantApproved?"بله":"خیر"}</td><td>{t.status}</td><td>{special?<div>
                {role==="عضو هیئت‌مدیره"&&board.filter(member=>member.active).map(member=><button key={member.id} className="text-button" disabled={t.boardVotes.includes(member.id)} onClick={()=>setTransfers(old=>old.map(x=>x.id===t.id&&!x.boardVotes.includes(member.id)?{...x,boardVotes:[...x.boardVotes,member.id]}:x))}>{member.name}: {t.boardVotes.includes(member.id)?"رأی ثبت شد":"ثبت رأی موافق"}</button>)}
                {role==="مدیر"&&<button className="text-button" onClick={()=>setTransfers(old=>old.map(x=>x.id===t.id?{...x,managerApproved:!x.managerApproved}:x))}>تأیید مدیر</button>}
                {role==="حسابدار"&&<button className="text-button" onClick={()=>setTransfers(old=>old.map(x=>x.id===t.id?{...x,accountantApproved:!x.accountantApproved,status:(x.boardVotes.length>=required&&x.managerApproved&&!x.accountantApproved)?"آماده ثبت نهایی":"در انتظار تأییدها"}:x))}>تأیید حسابدار</button>}
                {role==="حسابدار"&&approved&&t.status!=="ثبت نهایی"&&<button className="text-button" onClick={()=>{setTransactions(old=>[...old,{id:Date.now(),title:"انتقال به "+t.to,category:"انتقال بین حساب‌ها",amount:t.amount,date:today(),account:t.to,kind:"دریافت"},{id:Date.now()+1,title:"انتقال از "+t.from,category:"انتقال بین حساب‌ها",amount:t.amount,date:today(),account:t.from,kind:"هزینه"}]);setTransfers(old=>old.map(x=>x.id===t.id?{...x,status:"ثبت نهایی"}:x));}}>اجرای انتقال</button>}
              </div>:role==="حسابدار"?<button className="text-button" onClick={()=>{setTransactions(old=>[...old,{id:Date.now(),title:"انتقال به "+t.to,category:"انتقال بین حساب‌ها",amount:t.amount,date:today(),account:t.to,kind:"دریافت"},{id:Date.now()+1,title:"انتقال از "+t.from,category:"انتقال بین حساب‌ها",amount:t.amount,date:today(),account:t.from,kind:"هزینه"}]);setTransfers(old=>old.map(x=>x.id===t.id?{...x,status:"ثبت نهایی توسط حسابدار"}:x));}}>ثبت انتقال</button>:null}</td></tr>;})}
            </tbody></table></div>
            <div className="section-heading spaced"><div><h2>کنترل انتشار گزارش هزینه‌ها برای ساکنان</h2><p>حسابدار بازه مشاهده ماهانه را فعال و محدود می‌کند.</p></div></div>
            <div className="card access-card">
              <label className="check-row"><input type="checkbox" checked={residentExpenseWindow} onChange={e=>setResidentExpenseWindow(e.target.checked)}/> اجازه مشاهده هزینه‌ها برای ساکنان</label>
              <label>پایان مهلت مشاهده<input type="date" value={expenseWindowEnd} onChange={e=>setExpenseWindowEnd(e.target.value)}/></label>
              <p className="hint">در نسخه عملیاتی، بازه باید به‌صورت زمان‌دار و خودکار بسته شود؛ در این نمونه فعال/غیرفعال‌سازی دستی است.</p>
            </div>
          </>}
          <div className="card table-wrap"><h3>فهرست کامل هزینه‌ها و گردش مالی</h3><table><thead><tr><th>شرح</th><th>نوع</th><th>حساب</th><th>دسته‌بندی</th><th>تاریخ</th><th>مبلغ</th></tr></thead><tbody>{transactions.filter(t=>["مدیر","حسابدار","مسئول فضای سبز"].includes(role)||t.kind==="هزینه").map(t=><tr key={t.id}><td>{t.title}</td><td>{t.kind}</td><td>{t.account}</td><td>{t.category}</td><td>{t.date}</td><td className="amount">{money(t.amount)}</td></tr>)}</tbody></table></div>
          </>:<div className="card placeholder-panel">دسترسی مالی برای نقش فعلی فعال نیست یا مهلت انتشار هزینه‌ها پایان یافته است.</div>}</>}
        {page==="هیئت‌مدیره"&&<>{["مدیر","حسابدار","عضو هیئت‌مدیره"].includes(role)?<>
          <div className="section-heading"><div><h2>مصوبات و اطلاعیه‌های هیئت‌مدیره</h2><p>ثبت و نمایش موارد در تابلوی اعلانات</p></div><span className="tag">تابلوی اعلانات</span></div>
          <div className="section-heading spaced"><div><h2>اعضای فعال هیئت‌مدیره</h2><p>فهرست اعضای دارای دسترسی؛ تغییر دسترسی فقط از بخش مدیریت دسترسی توسط مدیر انجام می‌شود.</p></div><span className="tag">{board.filter(x=>x.active).length} عضو فعال</span></div>
          <div className="card list-card">{board.filter(x=>x.active).length?board.filter(x=>x.active).map(x=><div className="list-row" key={x.id}><div><b>{x.name}</b><small>عضو هیئت‌مدیره · دسترسی فعال</small></div><span className="soft-tag">فعال</span></div>):<p className="empty-state">عضو فعالی ثبت نشده است.</p>}</div>
          {["مدیر","عضو هیئت‌مدیره"].includes(role)&&resolutionComposer}
          <div className="card list-card">{resolutions.map(r=><article className="resolution-item" key={r.id}><div className="resolution-date">{r.date}</div><h3>{r.title}</h3><p>{r.detail||"بدون توضیحات تکمیلی"}</p>{r.image&&<img className="resolution-image" src={r.image} alt={"تصویر "+r.title}/>}</article>)}</div>
          </>:<div className="card placeholder-panel">این بخش برای مدیر، حسابدار و عضو هیئت‌مدیره فعال است.</div>}</>}
        {page === "تأسیسات" && (
          <div className="page-section">
            {["مدیر", "مسئول تأسیسات"].includes(role) ? (
              <>
                <div className="section-heading">
                  <div><h2>درخواست‌های تأسیسات</h2><p>ثبت خرابی، سرویس و پیگیری وضعیت تجهیزات؛ درخواست خرید نیز از کارتابل خرید پیگیری می‌شود.</p></div>
                  <button className="primary" type="button" onClick={()=>setPage("درخواست خرید")}>ثبت درخواست خرید</button><span className="tag">{work.length} درخواست</span>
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
        {(nav.slice(8,16).includes(page)||page==="سرایداری و نگهبانی"||page==="صندوق پیام‌ها") && <OperationsHub page={page} role={role} accountBalances={(["جاری","عمرانی","فوق‌العاده"] as const).reduce((out,account)=>({...out,[account]:transactions.filter(t=>t.account===account).reduce((sum,t)=>sum+(t.kind==="دریافت"?t.amount:-t.amount),0)}),{} as Record<"جاری"|"عمرانی"|"فوق‌العاده",number>)} onUnreadChange={setInboxUnread} onPurchaseComplete={(title,amount)=>setTransactions(old=>[{id:Date.now(),title:"خرید: "+title,category:"خرید و تدارکات",amount,date:today(),account:"جاری",kind:"هزینه"},...old])} />}
        {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="بستن">×</button></div>}
        <p className="demo-note">نسخه نمایشی است؛ احراز هویت، ذخیره امن فایل‌ها و داده‌ها، پیامک/ایمیل دعوت و اتصال واقعی درگاه پرداخت هنوز به بک‌اند نیاز دارند.</p>
      </section>
    </main>
  </div>;
}