import { SigningForm } from "../SigningForm";
export const metadata = {
  title: "Подписание договора",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page({ params }: { params: { token: string } }) {
  return <SigningForm token={params.token} />;
}
