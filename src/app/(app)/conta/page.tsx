import type { Metadata } from "next";
import { Section, SectionHeader } from "@/components/molecules/section-header";
import { DeleteAccountForm, JoinGroupForm, PasswordForm, ProfileForm } from "@/components/organisms/account-forms";
import { InviteCodeManager } from "@/components/organisms/group-actions";
import { ReminderToggle } from "@/components/organisms/reminder-toggle";
import { requireUser } from "@/lib/session";
import { getAccount } from "@/lib/services/users";

export const metadata: Metadata = { title: "Minha conta" };

export default async function AccountPage() {
  const user = await requireUser();
  const account = await getAccount(user.id);

  return (
    <>
      <SectionHeader level={1} title="Minha conta" />

      <Section id="perfil" title="Perfil">
        <ProfileForm name={account.name} email={account.email} />
      </Section>

      <Section id="senha" title="Senha">
        <PasswordForm />
      </Section>

      {account.role === "leader" ? (
        <Section id="grupo" title="Convite do grupo" description="Quem se cadastrar com este código entra no seu grupo.">
          <InviteCodeManager code={account.inviteCode ?? ""} />
        </Section>
      ) : (
        <>
          <Section id="lembrete" title="Lembrete diário">
            <ReminderToggle />
          </Section>
          <Section id="grupo" title="Meu grupo">
            <JoinGroupForm leaderName={account.leaderName} />
          </Section>
        </>
      )}

      <section className="grid gap-4 rounded-xl border border-destructive/30 p-5" aria-labelledby="excluir">
        <SectionHeader id="excluir" title="Apagar conta" />
        <DeleteAccountForm role={account.role} />
      </section>
    </>
  );
}
