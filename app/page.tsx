import Link from "next/link";

export default function Page() {
  return (
    <div className="flex flex-col">
      <Link href="/crash">Crash</Link>
      <Link href="/double">Double</Link>
      <Link href="/plinko">Plinko</Link>
      <Link href="/mines">Mines</Link>
    </div>
  );
}
