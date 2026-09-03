import { redirect } from "next/navigation";

// Rules merged into /learn — this old URL just forwards there.
export default function RulesPage() {
  redirect("/learn");
}
