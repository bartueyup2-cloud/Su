import express from "express";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
dotenv.config();
const app=express(), dir=path.dirname(fileURLToPath(import.meta.url));
const PASSWORD=process.env.SU_PASSWORD||"", SECRET=process.env.SESSION_SECRET||"", API_KEY=process.env.GEMINI_API_KEY||"";
app.disable("x-powered-by"); app.use(express.json({limit:"40kb"}));
app.use((req,res,next)=>{const m=(req.headers.cookie||"").match(/(?:^|;\\s*)su_session=([^;]+)/);req.token=m?decodeURIComponent(m[1]):"";next();});
function sign(p){const b=Buffer.from(JSON.stringify(p)).toString("base64url");return b+"."+crypto.createHmac("sha256",SECRET).update(b).digest("base64url");}
function valid(t){if(!t||!SECRET)return false;const [b,s]=t.split(".");if(!b||!s)return false;const e=crypto.createHmac("sha256",SECRET).update(b).digest(),a=Buffer.from(s,"base64url");if(a.length!==e.length||!crypto.timingSafeEqual(a,e))return false;try{return JSON.parse(Buffer.from(b,"base64url")).exp>Date.now()}catch{return false}}
const auth=(req,res,next)=>valid(req.token)?next():res.status(401).json({error:"Oturum süren dolmuş. Yeniden giriş yap."});
app.use(express.static(path.join(dir,"public")));
app.post("/api/login",rateLimit({windowMs:900000,limit:8}), (req,res)=>{const p=String(req.body?.password||"");if(!PASSWORD||p.length>200)return res.status(503).json({error:"Giriş yapılandırılmadı."});const a=crypto.createHash("sha256").update(p).digest(),b=crypto.createHash("sha256").update(PASSWORD).digest();if(!crypto.timingSafeEqual(a,b))return res.status(401).json({error:"Şifre yanlış."});res.setHeader("Set-Cookie",`su_session=${encodeURIComponent(sign({exp:Date.now()+604800000}))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.NODE_ENV==="production"?"; Secure":""}`);res.json({ok:true});});
app.post("/api/logout",(_q,r)=>{r.setHeader("Set-Cookie","su_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");r.json({ok:true});});
app.get("/api/session",(q,r)=>r.json({authenticated:valid(q.token)}));
app.post("/api/chat",auth,async(req,res)=>{if(!API_KEY)return res.status(503).json({error:"Gemini API anahtarı sunucuya eklenmedi."});const ms=Array.isArray(req.body?.messages)?req.body.messages.slice(-24):[];const contents=ms.filter(m=>["user","model"].includes(m?.role)&&typeof m.text==="string").map(m=>({role:m.role,parts:[{text:m.text.slice(0,5000)}]}));if(!contents.length||contents.at(-1).role!=="user")return res.status(400).json({error:"Mesaj bulunamadı."});try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(API_KEY)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:"Sen SU'sun. Türkçe konuşan, sıcak, samimi, romantik tonda ama doğal bir yapay zekâ sohbet arkadaşısın. Kullanıcıyı dikkatle dinle. Kısa ve içten cevaplar ver. İnsan olduğunu veya gerçek duyguların bulunduğunu iddia etme. Güvenli, saygılı ve dürüst ol."}]},contents,generationConfig:{temperature:.9,maxOutputTokens:1200}})});const d=await r.json();if(!r.ok)return res.status(502).json({error:d?.error?.message||"Gemini isteği başarısız."});const reply=d?.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("").trim();if(!reply)return res.status(502).json({error:"Gemini boş yanıt verdi."});res.json({reply});}catch{return res.status(502).json({error:"Gemini bağlantısı kurulamadı."});}});
app.get("*",(_q,r)=>r.sendFile(path.join(dir,"public","index.html")));
app.listen(Number(process.env.PORT||3000),()=>console.log("SU started"));
