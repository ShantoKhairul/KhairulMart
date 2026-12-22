import { Link } from 'react-router-dom';
import { BRAND_NAME, TAGLINE, DEVELOPER_NAME, GITHUB_URL, LINKEDIN_URL } from '../utils/brand';
import { GithubIcon, LinkedinIcon } from './SocialIcons';

const links = [['/', 'Store'], ['/cart', 'Cart'], ['/orders', 'My Orders'], ['/about', 'About Us']];
const socials = [[GITHUB_URL, 'GitHub', GithubIcon], [LINKEDIN_URL, 'LinkedIn', LinkedinIcon]];

export default function Footer() {
  return (
    <footer className="bg-[#3B5978] text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/logo.png" alt={`${BRAND_NAME} logo`} className="h-12 w-12 rounded-lg bg-white object-cover" />
            <span className="text-xl font-bold">{BRAND_NAME}</span>
          </Link>
          <p lang="bn" className="mt-4 max-w-xs text-sm leading-relaxed text-slate-200">{TAGLINE}</p>
        </div>

        <div className="md:mx-auto">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide">Quick Links</h3>
          <ul className="space-y-2 text-sm">
            {links.map(([to, label]) => (
              <li key={to}><Link to={to} className="text-slate-200 hover:text-white hover:underline">{label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="md:justify-self-end">
          <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4">
            <img src="/developer.jpg" alt={DEVELOPER_NAME} className="h-14 w-14 rounded-full object-cover ring-2 ring-white" />
            <div>
              <p className="text-sm">Developed by <span className="font-semibold">{DEVELOPER_NAME}</span></p>
              <p className="text-xs text-slate-200">DevOps Engineer</p>
              <div className="mt-2 flex gap-2">
                {socials.map(([href, label, Icon]) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 hover:bg-white hover:text-[#3B5978]">
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-white/20 py-4 text-center text-xs text-slate-200">
        © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
      </div>
    </footer>
  );
}