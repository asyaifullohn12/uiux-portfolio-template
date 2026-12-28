import {createHash} from 'node:crypto';

export function securityHeaders(html) {
  const boot = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)?.[1];
  if (!boot) throw Error('Missing theme script');
  const digest = createHash('sha256').update(boot).digest('base64');
  const policy = [
    "default-src 'none'", "base-uri 'none'", "frame-ancestors 'none'",
    "form-action 'none'", "object-src 'none'", "font-src 'self'",
    "img-src 'self' data:", "style-src 'self'", "style-src-attr 'unsafe-inline'",
    "script-src 'self' 'sha256-"+digest+"'", "script-src-attr 'none'"
  ];
  return {
    'Content-Security-Policy':policy.join('; '),
    'X-Frame-Options':'DENY',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Resource-Policy':'same-origin',
    'X-Robots-Tag':'noindex, noarchive'
  };
}

export function validateContacts(profile){
  for (const [key,host] of Object.entries({github:'github.com', linkedin:'www.linkedin.com', instagram:'www.instagram.com', telegram:'t.me'})){
    const url=new URL(profile[key]);
    if(url.protocol!=='https:' || url.host!==host || url.username || url.password)throw Error('Invalid '+key);
  }
  if(!/^\d{8,15}$/.test(profile.whatsapp) || !/^[\w.+-]+@[\w.-]+$/.test(profile.email))throw Error('Invalid contact');
}
