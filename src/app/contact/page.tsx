import { infoPages, pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata(infoPages.contact);
export default function Contact() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return <main className="frame prose"><h1>Contact</h1><p>For game feedback, bug reports, or privacy questions, contact the MiniKhel site operator.</p>{email ? <p><a href={'mailto:'+email}>{email}</a></p> : <p>A contact address has yet to be published.</p>}</main>;
}
