import { connection } from "next/server";
import { Home } from "@/components/home/Home";
import { piecesOrNone } from "@/lib/server/shop";

export default async function Page() {
  await connection();
  return <Home pieces={await piecesOrNone()} />;
}
