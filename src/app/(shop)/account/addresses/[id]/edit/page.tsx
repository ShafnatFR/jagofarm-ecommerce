import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { AddressForm } from "@/components/account/address-form";

export default async function EditAddressPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  const { id } = await params;
  const { error } = await searchParams;

  if (!user) {
    redirect("/login");
  }

  const [address, existingCount] = await Promise.all([
    prisma.address.findFirst({ where: { id, userId: user.id } }),
    prisma.address.count({ where: { userId: user.id } }),
  ]);

  if (!address) {
    notFound();
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Edit Alamat</h1>
        <Link
          href="/account/addresses"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Kembali
        </Link>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <AddressForm
        addressId={address.id}
        existingCount={existingCount}
        initialValues={{
          label: address.label,
          recipientName: address.recipientName,
          phone: address.phone,
          detail: address.detail ?? "",
          city: address.city,
          cityId: address.cityId ?? "",
          district: address.district ?? "",
          province: address.province,
          postalCode: address.postalCode,
          isDefault: address.isDefault,
        }}
      />

      <form
        action={`/api/user/addresses/${id}`}
        method="POST"
        className="border-t pt-6"
      >
        <input type="hidden" name="_method" value="DELETE" />
        <button
          type="submit"
          className="w-full px-4 py-2 text-red-600 hover:text-red-700 border border-red-300 rounded-lg hover:bg-red-50 transition-colors font-medium"
        >
          Hapus Alamat
        </button>
      </form>
    </div>
  );
}
