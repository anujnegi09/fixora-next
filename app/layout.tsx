import type { Metadata } from "next";
import { AuthModalProvider } from "@/components/auth/auth-modal";
import { Footer } from "@/components/footer/footer";
import { Navbar } from "@/components/navbar/navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fixora | Local help, made easy",
  description: "Find trusted local services in Dehradun with Fixora.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-screen flex flex-col">
        <AuthModalProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
        </AuthModalProvider>
      </body>
    </html>
  );
}
