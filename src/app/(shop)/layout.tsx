import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { getCurrentUser } from "@/lib/auth";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Status login dibaca di server (cookie jf_session) lalu diteruskan ke navbar;
  // tidak ada lagi panggilan auth dari browser.
  const user = await getCurrentUser();

  return (
    <>
      <Navbar
        user={user ? { name: user.name, email: user.email, role: user.role } : null}
      />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
