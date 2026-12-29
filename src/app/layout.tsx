import type { Metadata, Viewport } from "next";
import "@fontsource/dela-gothic-one";
import "@fontsource-variable/golos-text";
import "./globals.css";
import { getCatalog } from "@/lib/db";
import { StoreProvider } from "@/components/store";
import { Shell } from "@/components/shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "TOBE FOOD — донерная в Темиртау. Заказ еды онлайн",
  description: "Донеры, шаурма, бургеры и комбо в Темиртау. Доставка и самовывоз.",
};
export const viewport: Viewport = { themeColor: "#17110d", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <html lang="ru" data-scroll-behavior="smooth">
      <body>
        <StoreProvider initial={catalog}>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
