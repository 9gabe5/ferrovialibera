import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/adminAuth';
import Editor from './Editor';
export const dynamic='force-dynamic';
export const metadata={title:'Gestione Avvento | FerroViaLibera',robots:{index:false,follow:false}};
export default async function Page(){if(!process.env.ADMIN_PASSWORD?.trim()||!(await isAdmin()))redirect('/admin');return <Editor/>;}
