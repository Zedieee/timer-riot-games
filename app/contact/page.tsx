import Link from 'next/link';

export const metadata = {
  title: "Contact - LoL Season Timer",
  description: "Get in touch with the LoL Season Timer team.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-[#0A0E12]">
      <nav className="sticky top-0 z-50 border-b border-[rgba(200,170,110,0.12)] bg-black/80 backdrop-blur-xl">
        <div className="max-w-[1200px] mx-auto px-8 py-6 flex justify-between items-center">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-[#C8AA6E] hover:opacity-80 transition-opacity">
            LoL Season Timer
          </Link>
          <div className="flex gap-8">
            <Link href="/" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              Home
            </Link>
            <Link href="/about" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              About
            </Link>
            <Link href="/contact" className="text-sm font-semibold text-[#F0E6D2]">
              Contact
            </Link>
            <Link href="/privacy" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              Privacy
            </Link>
            <Link href="/embed/config" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              Embed
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-[1200px] mx-auto px-8 py-16">
        <h1 className="text-4xl font-bold text-white mb-8">Contact Us</h1>

        <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-8">
          <p className="text-gray-300 leading-relaxed mb-6">
            We&#39;d love to hear from you! Whether you have questions, suggestions, or found a bug, feel free to reach out.
          </p>

          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Email</h2>
              <p className="text-gray-300">
                For general inquiries, feedback, or support:
              </p>
              <a href="mailto:gargallocarnallabrianhermam@gmail.com" className="text-blue-400 hover:underline">
                gargallocarnallabrianhermam@gmail.com
              </a>
            </div>

            <div>
              <h2 className="text-xl font-bold text-white mb-2">Bug Reports</h2>
              <p className="text-gray-300">
                Found an issue? Let us know with as much detail as possible including:
              </p>
              <ul className="text-gray-300 ml-6 mt-2 space-y-1">
                <li>• What you were trying to do</li>
                <li>• What happened instead</li>
                <li>• Your browser and device type</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-white mb-2">Feature Requests</h2>
              <p className="text-gray-300">
                Have an idea to improve LoL Season Timer? We&#39;re always looking for ways to make the tool more useful for the League of Legends community.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-700/50">
            <p className="text-gray-400 text-sm">
              We typically respond within 24-48 hours. Please note that we&#39;re a small team and may take longer during busy periods.
            </p>
          </div>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
