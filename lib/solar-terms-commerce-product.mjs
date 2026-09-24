// The four versioned PDFs are private R2 objects. Public previews are rendered
// from these exact files; the full files are never copied into public/.
const root='24-solar-terms-kit/1.0/';
const pdf=(id,role,title,filename,pages,bytes,sha256,purpose)=>({
 id,role,title,format:'PDF',filename,pages,bytes,sha256,purpose,
 storage:'r2',r2Key:root+filename,deliveryStatus:'ready',public:false,
});

export const solarTermsCommerceProduct={
 id:'24-solar-terms-kit',slug:'24-solar-terms-kit',sku:'24-solar-terms-kit-v1',
 title:'A Year with the 24 Solar Terms',kind:'kit',status:'content_ready',visibility:'preview',
 bestFor:'Readers who want a practical, English-language guide to all 24 Chinese solar terms, regional foodways and everyday observation.',
 summary:'24 illustrated chapters and 24 modern recipes, with separate print and mobile editions, a printable observation booklet and a verified 2026 calendar.',
 version:'1.0',amountCents:1400,currency:'usd',
 files:[
  pdf('solar-main-print','guide','Main Book · Print Edition','FitRooted-24-Solar-Terms-main-book-print-v10.pdf',77,17857972,'60e9bd3c116a5a04b9c0ba67d2144103f8aa83160a8410cd0ce6a62eb73f0766','A4 print layout with all 24 chapters, 24 modern recipes, cultural context and sources.'),
  pdf('solar-main-mobile','mobile_edition','Main Book · Mobile Edition','FitRooted-24-Solar-Terms-main-book-mobile-v10.pdf',147,17917435,'2e0e3a935f8670aeae31225d4292bc7d597e6c195206fd76299bead4f698baf4','The same complete book reflowed into a narrower reading layout for phones.'),
  pdf('solar-observation','workbook','24-Term Observation Booklet','FitRooted-24-Solar-Terms-observation-booklet-v8.pdf',26,134163,'e03feb3977b40be064487c8e48bc654619e12e6053d583c87384dbab67d53350','One printable, fillable-on-paper observation page for each solar term.'),
  pdf('solar-calendar-2026','calendar','Verified 2026 Calendar','FitRooted-24-Solar-Terms-2026-calendar-supplement.pdf',1,87727,'06f77eadd23e1e0dd936915cdfde433425edc8a65cd93b2f60d68b2e510a262f','All 24 verified 2026 occurrence times, labelled in Hong Kong time.'),
 ],
 sections:[],sourceIds:[],
};
