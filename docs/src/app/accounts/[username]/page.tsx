/** Ghi chú tệp: mã nguồn cho src/app/accounts/[username]/page.tsx; mô tả trách nhiệm chính của module. */
/** Ghi chú tệp: mã nguồn cho src/app/accounts/[username]/page.tsx; mô tả trách nhiệm chính của module. */
import { redirect } from "next/navigation";

type AccountDetailPageProps = {
  params: {
    username: string;
  };
};/** Ghi chú: component React AccountDetailPage đảm nhận phần giao diện tương ứng. */
/** Ghi chú: component React AccountDetailPage đảm nhận phần giao diện tương ứng. */


export default function AccountDetailPage({ params }: AccountDetailPageProps) {
  redirect("/");
}
