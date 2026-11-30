"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowUp, Check, Mail } from "lucide-react";

const services = [
  "Courses & Programs",
  "Internships",
  "Career Opportunities",
  "Expert Instructors",
  "Verified Certificates",
];

const linkClass = "block w-fit text-[15px] font-semibold text-white/90 transition-colors hover:text-indigo-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-200";

export default function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const hideRoutes = [
    "/admin", "/register", "/login", "/courses", "/profile/setting",
    "/internships", "/onboarding",
  ];
  const shouldHide =
    hideRoutes.includes(pathname) ||
    pathname.startsWith("/course/") ||
    pathname.startsWith("/mentors/") ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/instructors/") ||
    pathname === "/mentors" ||
    pathname === "/instructors";

  if (shouldHide) return null;

  function handleNewsletterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subject = encodeURIComponent("Gocyn newsletter and updates");
    const body = encodeURIComponent(`Please add ${email} to Gocyn updates.`);
    window.location.href = `mailto:hello@Gocyn.com?subject=${subject}&body=${body}`;
    setSubmitted(true);
  }

  return (
    <footer className="relative mt-20 overflow-hidden bg-[#080d3d] text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[58px] bg-[#e8f0ff]" style={{ clipPath: "polygon(0 0, 100% 0, 91% 100%, 9% 100%)" }} aria-hidden="true" />
      <div className="relative mx-auto max-w-[1320px] px-5 pb-20 pt-28 sm:px-8 sm:pb-24 sm:pt-32">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-32 top-20 h-72 w-72 rotate-45 border border-cyan-200/10" />
          <div className="absolute -right-32 bottom-24 h-72 w-72 rotate-45 border border-cyan-200/10" />
        </div>

        <div className="relative mx-auto flex max-w-[1120px] justify-center overflow-hidden">
          <div className="flex min-w-max animate-[footer-marquee_32s_linear_infinite] items-center gap-3 px-3 motion-reduce:animate-none">
            {[...services, ...services].map((service, index) => (
              <span key={`${service}-${index}`} className="inline-flex items-center gap-3 rounded-full border border-indigo-300/10 bg-white/[0.025] py-2 pl-2 pr-4 text-sm font-semibold tracking-tight text-indigo-50">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100/15 text-white"><Check size={18} strokeWidth={2.5} /></span>
                {service}
              </span>
            ))}
          </div>
        </div>

        <div className="relative mx-auto mt-20 grid max-w-[1296px] gap-x-10 gap-y-12 sm:grid-cols-2 lg:mt-24 lg:grid-cols-[1fr_1.05fr_0.85fr_1.35fr] lg:gap-x-12">
          <section>
            <div className="mb-7 flex min-h-10 items-center gap-3">
              <Link href="/" aria-label="Gocyn home" className="inline-flex items-center gap-2">
                <Image src="/logo.png" alt="Gocyn logo" width={48} height={48} className="h-10 w-10 object-contain" />
                <span className="text-xl font-extrabold tracking-tight text-white">Gocyn</span>
              </Link>
              <span className="h-5 w-px bg-white/20" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-indigo-200">Resources</h2>
            </div>
            <ul className="space-y-3.5">
              <li><Link href="/about" className={linkClass}>About</Link></li>
              <li><Link href="/career" className={linkClass}>Careers</Link></li>
              <li><Link href="/faq" className={linkClass}>FAQ</Link></li>
              <li><Link href="/contactus" className={linkClass}>Contact Us</Link></li>
            </ul>
          </section>

          <section>
            <h2 className="mb-7 min-h-10 flex items-center text-sm font-semibold text-indigo-200">Learning</h2>
            <ul className="space-y-3.5">
              <li><Link href="/courses" className={linkClass}>Courses & programs</Link></li>
              <li><Link href="/instructors" className={linkClass}>Instructors</Link></li>
              <li><Link href="/verify" className={linkClass}>Certificate verification</Link></li>
              <li><Link href="/about" className={linkClass}>How Gocyn works</Link></li>
            </ul>
          </section>

          <section>
            <h2 className="mb-7 min-h-10 flex items-center text-sm font-semibold text-indigo-200">Opportunities</h2>
            <ul className="space-y-3.5">
              <li><Link href="/career" className={linkClass}>Jobs</Link></li>
              <li><Link href="/internships" className={linkClass}>Internships</Link></li>
              <li><Link href="/career" className={linkClass}>Career center</Link></li>
              <li><Link href="/report-issue" className={linkClass}>Report a problem</Link></li>
            </ul>
          </section>

          <section>
            <h2 className="mb-7 min-h-10 flex items-center text-sm font-semibold text-indigo-200">Newsletter</h2>
            <p className="max-w-sm text-[15px] leading-6 text-indigo-100/80">Sign up for Gocyn updates to hear about new courses, internships, and opportunities.</p>
            <form onSubmit={handleNewsletterSubmit} className="mt-7 flex max-w-[410px] items-center gap-2 rounded-full bg-white/10 p-2 pl-4 focus-within:ring-2 focus-within:ring-indigo-300">
              <Mail size={17} className="shrink-0 text-indigo-100/70" aria-hidden="true" />
              <label htmlFor="footer-newsletter-email" className="sr-only">Your email address</label>
              <input id="footer-newsletter-email" type="email" required value={email} onChange={(event) => { setEmail(event.target.value); setSubmitted(false); }} placeholder="Enter your email" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-indigo-100/65" />
              <button type="submit" className="shrink-0 rounded-full bg-indigo-600 px-6 py-3 text-xs font-bold tracking-wide text-white transition-colors hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">SEND</button>
            </form>
            {submitted && <p role="status" className="mt-2 text-xs text-indigo-100/80">Your email app is opening with a prefilled request.</p>}
            <Link href="/privacy-policy" className="mt-4 inline-block text-xs text-indigo-100/60 underline underline-offset-4 hover:text-white">Privacy policy</Link>
          </section>
        </div>
      </div>

      <div className="relative z-10 h-[52px] bg-[#080d3d] text-[#101744]">
        <div className="absolute inset-0 bg-[#e8f0ff]" style={{ clipPath: "polygon(11% 0, 89% 0, 91.5% 100%, 8.5% 100%)" }} aria-hidden="true" />
        <div className="relative mx-auto flex h-full max-w-[1296px] flex-col justify-center gap-1 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-sm font-medium">Copyright © {new Date().getFullYear()} Gocyn. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Link href="/terms-and-conditions" className="transition-colors hover:text-indigo-700">Terms of use</Link>
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-indigo-600" />
            <Link href="/privacy-policy" className="transition-colors hover:text-indigo-700">Privacy Policy</Link>
          </div>
        </div>
      </div>

      <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-6 right-6 z-40 grid h-11 w-11 place-items-center bg-indigo-600 text-white shadow-lg transition-colors hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">
        <ArrowUp size={20} />
      </button>

      <style jsx>{`@keyframes footer-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }`}</style>
    </footer>
  );
}
