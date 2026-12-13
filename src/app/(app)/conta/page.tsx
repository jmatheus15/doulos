import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LogoutButton } from "@/components/atoms/logout-button";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Section, SectionHeader } from "@/components/molecules/section-header";
import { DeleteAccountForm, JoinGroupForm, PasswordForm, ProfileForm } from "@/components/organisms/account-forms";
import { InviteCodeManager } from "@/components/organisms/group-actions";
import { EmailReminderToggle } from "@/components/organisms/email-reminder-toggle";
import { InstallApp } from "@/components/organisms/install-app";
import { ReminderHourPicker } from "@/components/organisms/reminder-hour-picker";
import { ReminderToggle } from "@/components/organisms/reminder-toggle";
import { TextSizePicker, ThemePicker } from "@/components/organisms/theme-picker";
import { mailConfigured } from "@/lib/mail";
import { requireUser } from "@/lib/session";
import { getAccount } from "@/lib/services/users";
import { TEXT_SIZE_COOKIE, THEME_COOKIE, parseTextSize, parseTheme } from "@/lib/theme";

export const metadata: Metadata = { title: "Minha conta" };

export default async function AccountPage() {
  const user = await requireUser();
  const account = await getAccount(user.id);
  const jar = await cookies();
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);
  const textSize = parseTextSize(jar.get(TEXT_SIZE_COOKIE)?.value);

  return (
    // Formulários numa coluna de leitura, mesmo na área larga do líder
    <div className="mx-auto grid w-full max-w-2xl gap-10">
      <SectionHeader level={1} title="Minha conta" />

      <Section id="perfil" title="Perfil">
        <ProfileForm name={account.name} email={account.email} birthDate={account.role === "disciple" ? account.birthDate : undefined} />
      </Section>

      <Section id="senha" title="Senha">
        <PasswordForm />
      </Section>

      <Section id="aparencia" title="Aparência" description="O modo escuro descansa a vista no devocional da noite, e a letra grande facilita a leitura. Vale neste aparelho.">
        <ThemePicker theme={theme} />
        <TextSizePicker size={textSize} />
      </Section>

      <Section id="lembrete" title="Notificações">
        <ReminderToggle role={account.role} />
        {account.role === "disciple" && (
          <>
            <ReminderHourPicker hour={account.reminderHour} />
            <EmailReminderToggle enabled={account.emailReminders} email={account.email} />
          </>
        )}
      </Section>

      {account.role === "leader" && (
        // O líder confere aqui se o e-mail do app foi configurado na Vercel (docs/email.md)
        <Section id="email-app" title="E-mail do app" description={'Usado no "Esqueci minha senha", no lembrete por e-mail e nos avisos de erro.'}>
          {mailConfigured() ? (
            <p role="status" className="rounded-lg bg-leaf-soft p-3 text-sm">
              <strong className="font-semibold">Ligado.</strong> Os e-mails saem de <span className="break-all">{process.env.GMAIL_USER}</span>.
            </p>
          ) : (
            <p role="status" className="rounded-lg bg-flame-soft p-3 text-sm">
              <strong className="font-semibold">Desligado.</strong> Ainda falta configurar a conta Gmail do grupo na Vercel. O passo a passo está em docs/email.md, no repositório.
            </p>
          )}
        </Section>
      )}

      {account.role === "leader" ? (
        <Section id="grupo" title="Convite do grupo" description="Quem se cadastrar com este código entra no seu grupo.">
          <InviteCodeManager code={account.inviteCode ?? ""} />
        </Section>
      ) : (
        <>
          <Section id="grupo" title="Meu grupo">
            <JoinGroupForm leaderName={account.leaderName} />
          </Section>
        </>
      )}

      <Section id="app" title="Aplicativo" description="Instale o Doulos para abrir direto da tela inicial, como qualquer app.">
        <InstallApp />
      </Section>

      <Section id="dados" title="Meus dados" description="Baixe tudo o que você escreveu no Doulos: diário, pedidos de oração e respostas da trilha.">
        {/* Download direto da API (mesma origem, com o cookie da sessão), ADR 0030 */}
        <div className="flex flex-wrap gap-2">
          <a href="/api/me/export" download className={buttonVariants({ variant: "outline" })}>
            Baixar meus dados
          </a>
          <a href="/api/me/export?format=json" download className={buttonVariants({ variant: "ghost" })}>
            Versão JSON
          </a>
        </div>
      </Section>

      {/* No celular o cabeçalho não tem o botão de sair (ADR 0024) */}
      <LogoutButton withLabel className="justify-self-start md:hidden" />

      <section className="grid gap-4 rounded-xl border border-destructive/30 p-5" aria-labelledby="excluir">
        <SectionHeader id="excluir" title="Apagar conta" />
        <DeleteAccountForm role={account.role} />
      </section>
    </div>
  );
}
