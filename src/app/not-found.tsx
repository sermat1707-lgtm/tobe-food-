import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-20 text-center">
      <h1 className="title mb-4">Такой страницы нет</h1>
      <Link href="/menu" className="btn-flame">Открыть меню</Link>
    </div>
  );
}
