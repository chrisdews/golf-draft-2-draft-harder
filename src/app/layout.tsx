import FlagIcon from "@/icons/FlagIcon";
import "./globals.css";
import { Inter } from "next/font/google";
import Link from "next/link";

import BurgerButton from "@/components/burger-button/BurgerButton";
import { MockAuthProvider } from "@/components/auth/MockAuthProvider";
import UserSwitcher from "@/components/auth/UserSwitcher";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Golf Draft",
  description: "Draft your favorite golfers for the PGA Tour",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen w-full`}>
        <MockAuthProvider>
          <nav className="bg-white dark:bg-gray-900 fixed w-full z-20 top-0 left-0 border-b border-gray-200 dark:border-gray-600">
            <div className="max-w-screen-xl flex flex-wrap items-center justify-between mx-auto p-4 gap-3">
              <Link href="/" className="flex items-center">
                <span className="h-8 mr-3">
                  <FlagIcon />
                </span>
                <span className="self-center text-xl font-semibold whitespace-nowrap dark:text-white">
                  Golf Draft
                </span>
              </Link>
              <div className="flex items-center gap-2 md:order-2">
                <UserSwitcher />
              </div>
              <BurgerButton />
            </div>
          </nav>

          <main className="pt-[76px] pb-12">{children}</main>
        </MockAuthProvider>
      </body>
    </html>
  );
}
