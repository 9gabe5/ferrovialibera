// A shareable certificate contains only the chosen name and completion date.
export async function exportDiplomaStory(name:string,completedAt:string){
 await document.fonts.ready;
 const load=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
 const [logo,scene]=await Promise.all([load('/avvento/logo-originale.png'),load('/avvento/2026/stazione.webp')]);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;const c=canvas.getContext('2d');if(!c)throw new Error('Immagine non disponibile.');
 c.fillStyle='#071d2c';c.fillRect(0,0,1080,1920);c.strokeStyle='#edc783';c.lineWidth=3;c.strokeRect(48,48,984,1824);
 const write=(text:string,y:number,size:number,color='#fffaf0',bold=false,width=870)=>{c.fillStyle=color;c.font=`${bold?'800':'400'} ${size}px "Bricolage Grotesque Variable", sans-serif`;c.textAlign='center';let line='';for(const word of text.split(' ')){const candidate=(line+' '+word).trim();if(c.measureText(candidate).width>width&&line){c.fillText(line,540,y);y+=size*1.3;line=word;}else line=candidate;}if(line)c.fillText(line,540,y);return y+size*1.3;};
 c.drawImage(logo,462,125,156,156);
 write('PRIDE EXPRESS · NATALE 2026',350,28,'#edc783',true);
 let y=write('Diploma ufficiale di Capotreno del Natale 2026',450,70,'#fffaf0',true);
 y=write(name,y+50,62,'#edc783',true);
 write('24 fermate. Un viaggio fatto di cultura ferroviaria, curiosità, inclusione e solidarietà.',y+50,37);
 c.drawImage(scene,85,1010,910,607);
 write('FerroViaLibera APS · '+new Date(completedAt).toLocaleDateString('it-IT',{timeZone:'Europe/Rome'}),1680,27,'#edc783');
 write('Un viaggio in cui nessuno resta a terra.',1730,30,'#fffaf0',true);
 write('Riconoscimento ludico e simbolico, non una qualifica professionale.',1780,23);
 write('ferrovialibera.it/avvento',1840,25,'#edc783');
 const a=document.createElement('a');a.download='diploma-capotreno-storia-2026.png';a.href=canvas.toDataURL('image/png');a.click();
}
export async function exportDiplomaPdf(node:HTMLElement){
 await document.fonts.ready;const [{toPng},{jsPDF}]=await Promise.all([import('html-to-image'),import('jspdf')]);
 const data=await toPng(node,{pixelRatio:3});const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});const props=pdf.getImageProperties(data);const width=Math.min(190,277*props.width/props.height),height=width*props.height/props.width;pdf.addImage(data,'PNG',(210-width)/2,(297-height)/2,width,height);pdf.save('diploma-capotreno-natale-2026.pdf');
}
