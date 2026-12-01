import type { Metadata } from 'next';
import { calendar } from '@/lib/avvento/calendar';
import { registrationEnabled } from '@/lib/avvento/server';
import Advent from './Advent';
import './avvento.css';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'L’Avvento sui binari 2026 | FerroViaLibera',description:'24 fermate. 24 sorprese. Un viaggio in cui nessuno resta a terra. Sali a bordo del Pride Express: il calendario dell’Avvento gratuito di FerroViaLibera APS.',alternates:{canonical:'/avvento'},openGraph:{title:'L’Avvento sui binari',description:'24 fermate. 24 sorprese. Un viaggio in cui nessuno resta a terra.',url:'/avvento',images:[{url:'/avvento/2026/stazione.webp',width:1536,height:1024,alt:'Illustrazione originale: un treno illuminato in una stazione innevata.'}]},robots:{index:true,follow:true}};
export default function Page(){return <Advent initial={{...calendar(new Date()),registrationEnabled:registrationEnabled(),profile:null,authenticated:false}}/>;}
