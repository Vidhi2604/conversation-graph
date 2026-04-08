import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh-65px)] flex-col items-center justify-center gap-4 text-center">
      <p className="text-5xl font-bold text-slate-700">404</p>
      <p className="text-lg font-medium text-slate-300">Journey not found</p>
      <p className="text-sm text-slate-500">
        No customer was found for that phone number in this workspace, or the number format is
        wrong.
      </p>
      <Link
        href="/"
        className="mt-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400"
      >
        Try another ID
      </Link>
    </div>
  )
}
