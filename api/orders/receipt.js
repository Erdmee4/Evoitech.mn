import {adminDb,json,method} from "../_lib/supabase.js";
import {notifyOwner} from "../_lib/email.js";

export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 try{
  const {order_no,phone,mime_type,file_base64}=req.body||{};
  if(!order_no||!phone||!file_base64)return json(res,400,{error:"Мэдээлэл дутуу байна."});
  if(!["image/jpeg","image/png","image/webp","application/pdf"].includes(mime_type))return json(res,400,{error:"JPG, PNG, WebP эсвэл PDF файл сонгоно уу."});
  const buffer=Buffer.from(file_base64,"base64");
  if(buffer.length>3*1024*1024)return json(res,400,{error:"Баримтын хэмжээ 3MB-аас бага байх ёстой."});
  const db=adminDb();
  const {data:order,error:oe}=await db.from("orders").select("*").eq("order_no",order_no).maybeSingle();
  if(oe||!order||order.phone!==phone||order.payment_status!=="pending")return json(res,404,{error:"Захиалга олдсонгүй эсвэл төлбөр аль хэдийн шалгагдсан байна."});
  const ext=mime_type==="application/pdf"?"pdf":mime_type.split("/")[1].replace("jpeg","jpg");
  const path=order.id+"/"+crypto.randomUUID()+"."+ext;
  const {error:up}=await db.storage.from("transfer-receipts").upload(path,buffer,{contentType:mime_type,upsert:false});
  if(up)throw up;
  const {error:ue}=await db.from("orders").update({receipt_path:path}).eq("id",order.id);
  if(ue)throw ue;

  // Retry the owner email on later uploads until Resend confirms a successful send.
  if(!order.receipt_notification_sent_at){
   try{
    await notifyOwner(db,{...order,receipt_path:path});
   }catch(emailError){
    console.error("[EVOITECH receipt] Receipt saved, but owner email failed:",emailError);
    return json(res,502,{error:"Баримт системд хадгалагдлаа. Гэхдээ эзний Gmail мэдэгдэл илгээгдсэнгүй: "+(emailError.message||"Email provider error")+". Ижил баримтаа дахин илгээж үзнэ үү.",receipt_saved:true,email_sent:false});
   }
   const {error:markError}=await db.from("orders").update({receipt_notification_sent_at:new Date().toISOString()}).eq("id",order.id);
   if(markError)console.error("[EVOITECH receipt] Email sent, but notification marker could not be saved:",markError.message);
  }
  return json(res,200,{success:true,email_sent:true,message:"Баримт хүлээн авлаа. Банкны орлого шалгасны дараа төлбөр баталгаажна."});
 }catch(e){
  return json(res,e.status||500,{error:e.message||"Баримт илгээхэд алдаа гарлаа."});
 }
}